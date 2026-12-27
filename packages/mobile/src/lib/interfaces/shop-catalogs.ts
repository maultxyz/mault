export interface ShopPhotoUpload {
  uri: string;
  fileName: string;
  mimeType: string;
}

export type PickedShopImage =
  | { status: "canceled" | "wrongType" | "tooLarge" }
  | { status: "picked"; upload: ShopPhotoUpload };
