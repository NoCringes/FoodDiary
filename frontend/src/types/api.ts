export type Gender = 'male' | 'female';
export type Goal = 'lose' | 'gain' | 'maintain';

export interface LoginResponse {
  token: string;
  message: string;
}

export interface MessageResponse {
  message: string;
}

export interface Profile {
  id: number;
  userId: number;
  weight: number;
  height: number;
  age: number;
  gender: Gender;
  goal: Goal;
  activityLevel: number;
}

export interface ProfileInput {
  weight: number;
  height: number;
  age: number;
  gender: Gender;
  goal: Goal;
  activityLevel: number;
}

export interface NutritionNorm {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface CachedProduct {
  id: number;
  name: string;
  kcal100g: number;
  protein100g: number;
  fat100g: number;
  carbs100g: number;
}

export type ProductSearchSource = 'cache' | 'openfoodfacts';

export interface ProductSearchResponse {
  source: ProductSearchSource;
  products: CachedProduct[];
}

export interface FoodEntry {
  id: number;
  productId: number;
  productName: string;
  date: string;
  weight: number;
  totalKcal: number;
  totalProtein: number;
  totalFat: number;
  totalCarbs: number;
  kcal100g: number;
  protein100g: number;
  fat100g: number;
  carbs100g: number;
}

export interface AddEntryInput {
  productId: number;
  weight: number;
  date: string;
}

export interface CalculateRequest {
  name: string;
  weightG: number;
  kcal100g: number;
  protein100g: number;
  fat100g: number;
  carbs100g: number;
}

export interface CalculateResponse {
  name: string;
  weightG: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface DailyStats {
  date: string;
  sumKcal: number;
  sumProtein: number;
  sumFat: number;
  sumCarbs: number;
}

export interface MacroBalance {
  protein: number;
  fat: number;
  carbs: number;
}
