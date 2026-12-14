
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ClothingMetadata } from '../models/clothing-metadata.model';

@Injectable({
  providedIn: 'root'
})
export class WardrobeApiService {

  private http = inject(HttpClient);

  private readonly API_URL = 'http://127.0.0.1:8000';

  analyzeClothingImage(file: File): Observable<ClothingMetadata> {

    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<ClothingMetadata>(
      `${this.API_URL}/wardrobe/analyze`,
      formData
    );
  }
}
