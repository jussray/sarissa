export const fields=Object.freeze(['scope','owner','control','observation','evidence','next']);
export function assessReview(input){
 const missing=fields.filter(key=>typeof input?.[key]!=='string'||!input[key].trim()||input[key].length>2000);
 return {status:missing.length?'INCOMPLETE':'READY_FOR_MANUAL_REVIEW',missing,evidence:'UNVERIFIED',authority:'NONE'};
}
