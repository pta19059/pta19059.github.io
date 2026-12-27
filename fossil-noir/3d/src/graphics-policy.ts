import type {Settings} from './types';

/** Internal buffers are bounded independently of a phone's devicePixelRatio. */
export function renderProfile(settings:Settings,width:number,height:number,touch:boolean,adaptiveScale=1){
 const aspect=Math.max(.3,Math.min(4,width/Math.max(1,height)));
 const enhanced=settings.rendering!=='retro';
 if(!enhanced||settings.resolution==='320'||settings.resolution==='640'){
  const small=settings.resolution==='320';
  return {width:small?320:640,height:small?200:400,enhanced,shadows:false,bloom:false};
 }
 const high=settings.quality==='high';
 const effects=high&&!touch&&(settings.resolution!=='auto'||adaptiveScale>.56);
 let targetHeight=settings.resolution==='1080'?1080:settings.resolution==='720'?720:Math.min(height,900);
 let targetWidth=targetHeight*aspect;
 const capWidth=touch?(high?960:720):(high?1920:1280);
 const capHeight=touch?(high?960:720):(high?1080:720);
 const budget=touch?(high?460800:259200):(high?2073600:921600);
 let factor=Math.min(1,capWidth/targetWidth,capHeight/targetHeight,Math.sqrt(budget/(targetWidth*targetHeight)));
 // Adaptive never supersamples a CSS-sized viewport and has a lower bound.
 if(settings.resolution==='auto')factor*=Math.max(touch&&high?.64:.55,Math.min(1,adaptiveScale));
 targetWidth=Math.max(160,Math.floor(targetWidth*factor));targetHeight=Math.max(120,Math.floor(targetHeight*factor));
 return {width:targetWidth,height:targetHeight,enhanced,shadows:effects,bloom:effects};
}

/** Measure wall time independently of the clamped physics step.
 * Ignore a single hitch but respond quickly to sustained very slow frames. */
export class AdaptiveResolution {
  scale = 1;
  private last?: number;
  private samples = 0;
  private slow = 0;
  private average = 16.7;

  resetTiming() {
    this.last = undefined;
    this.samples = this.slow = 0;
    this.average = 16.7;
  }

  update(now: number): boolean {
    const previous = this.last;
    this.last = now;
    if (previous === undefined || now <= previous) return false;
    const interval = now - previous;
    this.slow = interval > 85 ? this.slow + 1 : 0;
    this.average += (Math.min(interval, 100) - this.average) * .04;
    this.samples++;
    if (this.slow >= 5 && this.scale > .55) this.scale = .55;
    else if (this.samples >= 90 && this.average > 30 && this.scale > .55) this.scale = Math.max(.55, this.scale - .12);
    else if (this.samples >= 240 && this.average < 18 && this.scale < 1) this.scale = Math.min(1, this.scale + .08);
    else return false;
    this.resetTiming();
    return true;
  }
}
