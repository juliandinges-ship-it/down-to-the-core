// Per-material colour grading: desaturate + tint the albedo so stylised assets sit in a realistic palette.
// newer Babylon versions ask for the shader code inside super() – before this.sat exists –
// so the values are handed over through this variable as well
let pending = { sat: 0.6, tint: [1, 1, 1] };
export class GradePlugin extends BABYLON.MaterialPluginBase {
  constructor(material, sat = 0.6, tint = [1, 1, 1]) {
    pending = { sat, tint };
    super(material, 'DttcGrade', 230, { DTTC_GRADE: false });
    this.sat = sat; this.tint = tint;
    this._enable(true);
  }
  prepareDefines(d) { d.DTTC_GRADE = true; }
  getClassName() { return 'DttcGradePlugin'; }
  getCustomCode(type) {
    if (type !== 'fragment') return null;
    const f = (v) => Number(v).toFixed(3);
    const sat = this.sat ?? pending.sat, tint = this.tint ?? pending.tint;
    return {
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #ifdef DTTC_GRADE
        {
          float gL = dot(surfaceAlbedo, vec3(0.299, 0.587, 0.114));
          surfaceAlbedo = mix(vec3(gL), surfaceAlbedo, ${f(sat)}) * vec3(${f(tint[0])}, ${f(tint[1])}, ${f(tint[2])});
        }
        #endif`,
    };
  }
}

export function grade(material, sat, tint) {
  if (!material || material.dttcGrade) return;
  try { material.dttcGrade = new GradePlugin(material, sat, tint); } catch (e) { console.warn('grade failed', e); }
}
