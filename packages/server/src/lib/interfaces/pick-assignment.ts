export interface AssignablePickRow {
  id: number;
  guid: string | null;
  name: string;
  assignedToUserId: string | null;
}

export type PickAssignmentPurpose = "pick" | "manage";
