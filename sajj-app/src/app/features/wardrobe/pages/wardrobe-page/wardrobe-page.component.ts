
import {
  Component,
  OnInit,
  inject,
  ViewChild,
  ElementRef,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { BottomNavComponent } from '../../../../shared/components/bottom-nav/bottom-nav.component';
import { ProfileDropdownComponent } from '../../../../shared/components/profile-dropdown/profile-dropdown.component';

import { WardrobeService } from '../../../../core/services/wardrobe.service';
import { WardrobeApiService } from '../../../../core/services/wardrobe-api.service';

import {
  ClothingItem,
  ClothingCategory,
  Season,
  Occasion
} from '../../../../core/models/clothing-item.model';

import { ClothingMetadata } from '../../../../core/models/clothing-metadata.model';

@Component({
  selector: 'app-wardrobe-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    BottomNavComponent,
    ProfileDropdownComponent
  ],
  templateUrl: './wardrobe-page.component.html',
  styleUrls: ['./wardrobe-page.component.scss']
})
export class WardrobePageComponent implements OnInit {

  @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;

  private wardrobeService = inject(WardrobeService);
  private wardrobeApi = inject(WardrobeApiService);
  private cdr = inject(ChangeDetectorRef);

  // Wardrobe data
  items: ClothingItem[] = [];
  filteredItems: ClothingItem[] = [];

  selectedCategory: ClothingCategory | 'all' = 'all';
  selectedItem: ClothingItem | null = null;

  // Search states
  searchExpanded = false;
  searchQuery = '';
  isSearchActive = false;

  // Modal states
  showAddModal = false;
  showDetailModal = false;
  showDeleteConfirm = false;
  isEditMode = false;

  // 1 = Upload, 2 = Analyzing, 3 = Review
  currentStep = 1;

  // AI analysis states
  analysisError = '';

  // Available options
  allSeasons: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

  allOccasions: Occasion[] = [
    'Everyday',
    'Casual',
    'Work',
    'Formal',
    'Party',
    'Festive'
  ];

  newStyleTag = '';

  // File handling
  private imageFile: File | null = null;

  // Form data
  newItem: Partial<ClothingItem> = {
    name: '',
    category: 'tops',
    imageUrl: '',
    color: '',
    seasons: [],
    occasions: [],
    styleTags: []
  };

  // Categories
  categories: Array<{ id: ClothingCategory | 'all'; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'tops', label: 'Tops' },
    { id: 'bottoms', label: 'Bottoms' },
    { id: 'dresses', label: 'Dresses' },
    { id: 'outerwear', label: 'Outerwear' },
    { id: 'shoes', label: 'Shoes' },
    { id: 'accessories', label: 'Accessories' }
  ];

  ngOnInit() {
    this.loadItems();
  }

  // Load wardrobe items
  loadItems() {
    this.items = this.wardrobeService.getItems();
    this.filterItems();
  }

  // Filter by category and search
  filterItems() {
    let filtered = this.items;

    if (this.selectedCategory !== 'all') {
      filtered = filtered.filter(
        item => item.category === this.selectedCategory
      );
    }

    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase().trim();

      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(query) ||
        (item.color && item.color.toLowerCase().includes(query))
      );
    }

    this.filteredItems = filtered;
  }

  selectCategory(category: ClothingCategory | 'all') {
    this.selectedCategory = category;
    this.filterItems();
  }

  getTotalCount(): number {
    return this.wardrobeService.getTotalCount();
  }

  getCategoryLabel(category: ClothingCategory): string {
    const cat = this.categories.find(c => c.id === category);
    return cat?.label || category;
  }

  // --------------------------------
  // ADD ITEM MODAL
  // --------------------------------

  openAddModal() {
    this.isEditMode = false;
    this.currentStep = 1;
    this.resetForm();

    this.showAddModal = true;
    document.body.style.overflow = 'hidden';
  }

  closeAddModal() {
    this.showAddModal = false;
    this.currentStep = 1;

    this.resetForm();

    document.body.style.overflow = '';
  }

  resetForm() {
    this.revokePreview();

    this.newItem = {
      name: '',
      category: 'tops',
      imageUrl: '',
      color: '',
      seasons: [],
      occasions: [],
      styleTags: []
    };

    this.newStyleTag = '';
    this.analysisError = '';
  }

  // --------------------------------
  // IMAGE UPLOAD
  // --------------------------------

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files[0]) {
      const file = input.files[0];

      this.processFile(file);

      // Allow selecting the same file again
      input.value = '';
    }
  }

  processFile(file: File) {

    // Maximum file size: 10 MB
    if (file.size > 10 * 1024 * 1024) {
      alert('Image size should be less than 10MB');
      return;
    }

    // Supported formats
    const validTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!validTypes.includes(file.type)) {
      alert('Please upload a JPG, PNG, or WebP image');
      return;
    }

    this.revokePreview();

    // Preserve the original file for the backend API
    this.imageFile = file;

    // Create a temporary URL for the image preview
    this.newItem.imageUrl = URL.createObjectURL(file);

    this.analysisError = '';
  }

  removeImage() {
    this.revokePreview();
    this.newItem.imageUrl = '';
    this.analysisError = '';
  }

  private revokePreview() {
    if (this.newItem.imageUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(this.newItem.imageUrl);
    }

    this.imageFile = null;
  }

  // Convert image to Base64 for temporary local storage
  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);

      reader.readAsDataURL(file);
    });
  }

  // --------------------------------
  // DRAG AND DROP
  // --------------------------------

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();

    if (
      event.dataTransfer?.files &&
      event.dataTransfer.files.length > 0
    ) {
      const file = event.dataTransfer.files[0];
      this.processFile(file);
    }
  }

  // --------------------------------
  // AI CLOTHING ANALYSIS
  // --------------------------------

  goToReview() {

    if (!this.imageFile) {
      this.analysisError = 'Please upload an image first.';
      return;
    }

    // Move to analyzing screen
    this.currentStep = 2;
    this.analysisError = '';

    // Send image to FastAPI backend
    this.wardrobeApi.analyzeClothingImage(this.imageFile).subscribe({

      next: (metadata: ClothingMetadata) => {

        console.log('AI analysis successful:', metadata);

        // Populate the form with AI-generated metadata
        this.applyAIMetadata(metadata);

        // Move to review screen
        this.currentStep = 3;

        this.cdr.markForCheck();
      },

      error: (error) => {

        console.error('AI analysis failed:', error);

        this.analysisError =
          typeof error.error?.detail === 'string'
            ? error.error.detail
            : 'Unable to analyze this image. Please try again.';

        // Return to upload screen so the user can retry
        this.currentStep = 1;

        this.cdr.markForCheck();
      }

    });
  }

  // Map backend metadata to frontend form fields
  private applyAIMetadata(metadata: ClothingMetadata) {

    this.newItem.name = metadata.name;
    this.newItem.category = metadata.category;
    this.newItem.color = metadata.color;

    // Backend uses "season" and lowercase values.
    // Frontend uses "seasons" and title-case values.
    this.newItem.seasons = metadata.season.map(
      season => this.capitalize(season)
    ) as Season[];

    this.newItem.occasions = metadata.occasions.map(
      occasion => this.capitalize(occasion)
    ) as Occasion[];

    this.newItem.styleTags = metadata.styleTags;
  }

  private capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  // Return to upload screen
  goBackToUpload() {
    this.currentStep = 1;
    this.analysisError = '';
  }

  // --------------------------------
  // SEASON SELECTION
  // --------------------------------

  toggleSeason(season: Season) {

    if (!this.newItem.seasons) {
      this.newItem.seasons = [];
    }

    const index = this.newItem.seasons.indexOf(season);

    if (index > -1) {
      this.newItem.seasons.splice(index, 1);
    } else {
      this.newItem.seasons.push(season);
    }
  }

  isSeasonSelected(season: Season): boolean {
    return this.newItem.seasons?.includes(season) || false;
  }

  // --------------------------------
  // OCCASION SELECTION
  // --------------------------------

  toggleOccasion(occasion: Occasion) {

    if (!this.newItem.occasions) {
      this.newItem.occasions = [];
    }

    const index = this.newItem.occasions.indexOf(occasion);

    if (index > -1) {
      this.newItem.occasions.splice(index, 1);
    } else {
      this.newItem.occasions.push(occasion);
    }
  }

  isOccasionSelected(occasion: Occasion): boolean {
    return this.newItem.occasions?.includes(occasion) || false;
  }

  // --------------------------------
  // STYLE TAGS
  // --------------------------------

  addStyleTag() {

    if (
      this.newStyleTag.trim() &&
      this.newItem.styleTags
    ) {

      if (!this.newItem.styleTags.includes(this.newStyleTag.trim())) {
        this.newItem.styleTags.push(this.newStyleTag.trim());
      }

      this.newStyleTag = '';
    }
  }

  removeStyleTag(tag: string) {

    if (this.newItem.styleTags) {

      const index = this.newItem.styleTags.indexOf(tag);

      if (index > -1) {
        this.newItem.styleTags.splice(index, 1);
      }
    }
  }

  // --------------------------------
  // SAVE ITEM
  // --------------------------------

  async addItem() {

    if (!this.newItem.name || !this.newItem.category) {
      alert('Please provide at least a name and category');
      return;
    }

    // Convert the temporary image preview into Base64
    // so the existing WardrobeService can store it.
    if (this.imageFile) {

      const previewUrl = this.newItem.imageUrl;
      const file = this.imageFile;

      try {
        this.newItem.imageUrl = await this.fileToDataUrl(file);

        if (previewUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(previewUrl);
        }

        this.imageFile = null;

      } catch (error) {
        console.error('Image conversion failed:', error);
        alert('Unable to save this image. Please try again.');
        return;
      }
    }

    if (this.isEditMode && this.selectedItem) {

      // Update existing item
      this.wardrobeService.updateItem(
        this.selectedItem.id,
        this.newItem
      );

    } else {

      // Add new item
      this.wardrobeService.addItem(
        this.newItem as Omit<
          ClothingItem,
          'id' | 'wearCount' | 'createdAt'
        >
      );
    }

    this.loadItems();
    this.closeAddModal();

    this.cdr.markForCheck();
  }

  // --------------------------------
  // ITEM DETAIL MODAL
  // --------------------------------

  openItemDetail(item: ClothingItem) {
    this.selectedItem = item;
    this.showDetailModal = true;

    document.body.style.overflow = 'hidden';
  }

  closeDetailModal() {
    this.showDetailModal = false;
    this.selectedItem = null;

    document.body.style.overflow = '';
  }

  markAsWorn() {

    if (this.selectedItem) {

      this.wardrobeService.incrementWearCount(
        this.selectedItem.id
      );

      this.loadItems();

      // Refresh selected item
      this.selectedItem =
        this.wardrobeService.getItemById(this.selectedItem.id) || null;
    }
  }

  // --------------------------------
  // EDIT ITEM
  // --------------------------------

  
editItem() {
  if (this.selectedItem) {

    // Preserve the original item before closing its detail modal
    const itemToEdit = this.selectedItem;

    this.isEditMode = true;
    this.currentStep = 3;

    this.newItem = {
      name: itemToEdit.name,
      category: itemToEdit.category,
      imageUrl: itemToEdit.imageUrl,
      color: itemToEdit.color,
      seasons: [...(itemToEdit.seasons || [])],
      occasions: [...(itemToEdit.occasions || [])],
      styleTags: [...(itemToEdit.styleTags || [])]
    };

    this.closeDetailModal();

    // Restore the reference so Save updates the existing item
    this.selectedItem = itemToEdit;

    this.showAddModal = true;
    document.body.style.overflow = 'hidden';
  }
}

  // --------------------------------
  // DELETE ITEM
  // --------------------------------

  confirmDelete() {
    this.showDeleteConfirm = true;
  }

  cancelDelete() {
    this.showDeleteConfirm = false;
  }

  deleteItem() {

    if (this.selectedItem) {

      this.wardrobeService.deleteItem(this.selectedItem.id);

      this.loadItems();

      this.showDeleteConfirm = false;

      this.closeDetailModal();
    }
  }

  // --------------------------------
  // DATE FORMATTING
  // --------------------------------

  formatDate(dateString?: string): string {

    if (!dateString) {
      return 'Never';
    }

    const date = new Date(dateString);

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  // --------------------------------
  // SEARCH
  // --------------------------------

  onSearchButtonClick() {

    if (!this.searchExpanded) {

      this.searchExpanded = true;

      setTimeout(() => {
        this.searchInput?.nativeElement.focus();
      }, 100);

    } else if (this.searchQuery.trim()) {

      this.performSearch();
    }
  }

  performSearch() {

    if (this.searchQuery.trim()) {
      this.isSearchActive = true;
      this.filterItems();
    }
  }

  clearSearch() {
    this.searchQuery = '';
    this.isSearchActive = false;
    this.searchExpanded = false;

    this.filterItems();
  }

}
