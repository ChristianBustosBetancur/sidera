export interface CatalogSceneHandle {destroy():void;setValue(value:number):void;getValue?():number}
export interface CatalogRuntime {mount(canvas:HTMLCanvasElement,options:{code:string;onChange?:(detail:Record<string,unknown>)=>void}):CatalogSceneHandle;setPlaying(playing:boolean):void;destroy():void}
export function createCatalogRuntime(options?:{playing?:boolean;assetBase?:string;portraitSource?:(code:string,view:number)=>string}):CatalogRuntime;
