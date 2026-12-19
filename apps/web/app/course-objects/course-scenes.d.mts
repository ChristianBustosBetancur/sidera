export type CourseSceneId = 'differential'|'integral'|'linear-algebra'|'vector-geometry'|'differential-equations'|'graph-theory';
export interface SceneSpec { title:string; sub:string; label:string; min:number; max:number; step:number; value:number; hint:string }
export interface SceneDetail {value:number;readout:string;route:string;parameter:string;displayValue:string}
export interface SceneHandle {setValue(value:number):void;getValue():number;destroy():void}
export interface SceneRuntime {mount(canvas:HTMLCanvasElement,options:{kind:CourseSceneId;onChange?:(detail:SceneDetail)=>void}):SceneHandle;getPlaying():boolean;setPlaying(value:boolean):void;destroy():void}
export const COURSE_SCENE_IDS:readonly CourseSceneId[];
export const COURSE_SCENE_SPECS:Readonly<Record<CourseSceneId,Readonly<SceneSpec>>>;
export { COURSE_SCENE_BY_CODE, sceneForCourseCode } from "./course-scene-codes.mjs";
export function createCourseSceneRuntime(options?:{playing?:boolean}):SceneRuntime;
