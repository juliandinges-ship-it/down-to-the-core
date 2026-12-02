// Per-material colour grading: desaturate + tint the albedo so stylised assets sit in a realistic palette.
export class GradePlugin extends BABYLON.MaterialPluginBase {
  constructor(material, sat = 0.6, tint = [1, 1, 1]) {
    super(material, 'DttcGrade', 230, { DTTC_GRADE: false });
    this.sat = sat; this.tint = tint;
    this._enable(true);
  }
  prepareDefines(d) { d.DTTC_GRADE = true; }
  getClassName() { return 'DttcGradePlugin'; }
  getCustomCode(type) {
    if (type !== 'fragment') return null;
    const f = (v) => v.toFixed(3);
    return {
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #ifdef DTTC_GRADE
        {
          float gL = dot(surfaceAlbedo, vec3(0.299, 0.587, 0.114));
          surfaceAlbedo = mix(vec3(gL), surfaceAlbedo, ${f(this.sat)}) * vec3(${f(this.tint[0])}, ${f(this.tint[1])}, ${f(this.tint[2])});
        }
        #endif`,
    };
  }
}

export function grade(material, sat, tint) {
  if (!material || material.dttcGrade) return;
  try { material.dttcGrade = new GradePlugin(material, sat, tint); } catch (e) { console.warn('grade failed', e); }
}
