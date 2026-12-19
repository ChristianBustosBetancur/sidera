export interface CourseSpec {code:string;name:string;family:string;concept:string;kind:'legacy'|'character'|'object';person?:string;life?:string;interaction?:string;aliases?:Record<string,string>}
export const CATALOG:CourseSpec[];
export const BY_CODE:Readonly<Record<string,CourseSpec>>;
export function normalizeCode(code:string):string|null;
export function courseSpec(code:string):CourseSpec|null;
