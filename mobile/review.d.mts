export type ReviewField='scope'|'owner'|'control'|'observation'|'evidence'|'next';
export const fields: readonly ReviewField[];
export function assessReview(input:Partial<Record<ReviewField,string>>):{status:'INCOMPLETE'|'READY_FOR_MANUAL_REVIEW';missing:ReviewField[];evidence:'UNVERIFIED';authority:'NONE'};
