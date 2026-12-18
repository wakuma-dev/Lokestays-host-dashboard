export interface PropertyLocation {
  readonly city: string;
  readonly neighborhood?: string | null;
  readonly address: string;
  readonly latitude: number;
  readonly longitude: number;
}
