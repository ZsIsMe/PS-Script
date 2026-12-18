/// <reference path="text_parser.ts" />
namespace LabelPlus {
export interface MeoAnnotation { type: string; start: number; end: number; text?: string; }
export interface MeoCustomStyles { annotations?: MeoAnnotation[]; [key: string]: any; }
export function normalizedAnnotationInput(text: string, custom?: MeoCustomStyles) {
    let normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (text.indexOf('\r\n') < 0 || !custom || !(custom.annotations instanceof Array)) return { text: normalized.replace(/\n/g, '\r'), custom: custom };
    let copy: MeoCustomStyles = {};
    for (let key in custom) if (custom.hasOwnProperty(key)) copy[key] = custom[key];
    copy.annotations = [];
    for (let i = 0; i < custom.annotations.length; i++) {
        let mark = custom.annotations[i];
        if (!mark || typeof mark.start !== 'number' || typeof mark.end !== 'number') continue;
        copy.annotations.push({ type: mark.type, text: mark.text,
            start: text.slice(0, mark.start).replace(/\r\n/g, '\n').length,
            end: text.slice(0, mark.end).replace(/\r\n/g, '\n').length });
    }
    return { text: normalized.replace(/\n/g, '\r'), custom: copy };
}
export interface AnnotationChar { text: string; source: number; scale?: number; tracking?: number; font?: string; leading?: number; gap?: number; advance?: number; }
const annotationEligible = (c: string) => !!c && !/[\s\u0000-\u00ff\u2000-\u206f\u3000-\u303f\uff00-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65\ud800-\udfff]/.test(c);
function annotationFullWidth(text: string) { return text.replace(/[!-~]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xfee0)); }
// Returns a text/style plan. Coordinates and rotation remain the existing
// importer's responsibility. Source offsets refer to the original UTF-16 text.
export function annotationPlan(text: string, custom?: MeoCustomStyles): AnnotationChar[] | null {
    if (!custom || !(custom.annotations instanceof Array)) return null;
    let marks: MeoAnnotation[] = [];
    for (let mi = 0; mi < custom.annotations.length; mi++) {
      let a = custom.annotations[mi];
      if (a && (a.type === 'emphasis' || a.type === 'ruby') && isFinite(a.start) && isFinite(a.end)
        && Math.floor(a.start) === a.start && Math.floor(a.end) === a.end && a.start >= 0 && a.start < a.end && a.end <= text.length
        && (a.type !== 'ruby' || (typeof a.text === 'string' && !!a.text.replace(/\s/g, '')))) marks.push(a);
    }
    if (!marks.length) return null;
    marks.sort((a, b) => a.start - b.start || (a.type === b.type ? 0 : a.type === "ruby" ? -1 : 1));
    let lines = text.split('\r'), starts: number[] = [], offset = 0;
    for (let i = 0; i < lines.length; i++) { starts.push(offset); offset += lines[i].length + 1; }
    let extras: AnnotationChar[][][] = [], any = false;
    for (let line = 0; line < lines.length; line++) {
        let tracks: AnnotationChar[][] = [];
        for (let mi = 0; mi < marks.length; mi++) {
            let m = marks[mi], from = Math.max(starts[line], m.start), to = Math.min(starts[line] + lines[line].length, m.end);
            let chars: number[] = [];
            for (let i = from; i < to; i++) if (annotationEligible(text.charAt(i))) chars.push(i);
            if (!chars.length) continue;
            let track: AnnotationChar[] = [];
            let widthBefore = 0;
            for (let i = starts[line]; i < chars[0]; i++) widthBefore += /[\u0000-\u00ff]/.test(text.charAt(i)) ? 500 : 1000;

            if (m.type === 'emphasis') {
                let previous = chars[0];
                for (let i = 0; i < chars.length; i++) {
                    if (chars[i] > previous) track.push({ text: ' ', source: chars[i], tracking: (chars[i] - previous) * 1000 - 250 });
                    track.push({ text: '\u00b7', source: chars[i], font: 'AdobeFanHeitiStd-Bold' });
                    previous = chars[i] + 1;
                }
            } else {
                let all = 0, preceding = 0;
                for (let i = m.start; i < m.end; i++) if (annotationEligible(text.charAt(i))) { all++; if (i < chars[0]) preceding++; }
                let full = annotationFullWidth(m.text || '').replace(/\s/g, '');
                let begin = Math.round(full.length * preceding / all), end = Math.round(full.length * (preceding + chars.length) / all);
                let note = full.slice(begin, end);
                if (!note) continue;
                let shrink = 2.5 + .33 * note.length / chars.length;
                let space = (1000 * chars.length - 1000 / shrink * note.length) / (note.length + 1);
                track.push({ text: ' ', source: chars[0], tracking: space - 250 });
                for (let i = 0; i < note.length; i++) track.push({ text: note.charAt(i), source: chars[0], scale: 100 / shrink, tracking: space * shrink });
            }
            // Pack non-overlapping marks into one added line, as the original
            // script does. Overlapping dot/ruby spans occupy successive lines.
            let used = false;
            for (let ti = 0; ti < tracks.length; ti++) {
                let tail = tracks[ti][tracks[ti].length - 1];
                let advance = tail.advance || 0;
                if (widthBefore >= advance) {
                    if (widthBefore > advance) tracks[ti].push({ text: ' ', source: chars[0], tracking: widthBefore - advance - 250 });
                    for (let ci = 0; ci < track.length; ci++) tracks[ti].push(track[ci]);
                    tracks[ti][tracks[ti].length - 1].advance = widthBefore + chars.length * 1000;
                    used = true; break;
                }
            }
            if (!used) {
                if (widthBefore) track.unshift({ text: ' ', source: chars[0], tracking: widthBefore - 250 });
                track[track.length - 1].advance = widthBefore + chars.length * 1000;
                tracks.push(track);
            }
            any = true;
        }
        extras.push(tracks);
    }
    if (!any) return null;
    let result: AnnotationChar[] = [];
    for (let line = 0; line < lines.length; line++) {
        // Each annotation is an additional editable row/column in the same layer.
        for (let t = 0; t < extras[line].length; t++) {
            let track = extras[line][t];
            for (let j = 0; j < track.length; j++) { track[j].leading = .7 * .9; result.push(track[j]); }
            result.push({ text: '\r', source: starts[line], leading: .7 * .9 });
        }
        for (let j = 0; j < lines[line].length; j++) {
            let ch: AnnotationChar = { text: lines[line].charAt(j), source: starts[line] + j };
            if (extras[line].length || (line + 1 < lines.length && extras[line + 1].length)) ch.leading = .7 / .9;
            result.push(ch);
        }
        if (line + 1 < lines.length) result.push({ text: '\r', source: starts[line] + lines[line].length,
            leading: extras[line + 1].length ? .7 / .9 : undefined });
    }
    return result;
}
export function applyMeoAnnotations(text: string, custom?: MeoCustomStyles, vertical: boolean = true): void {
    let plan = annotationPlan(text, custom);
    if (!plan) return;
    let s = (name: string) => app.stringIDToTypeID(name), c = (name: string) => app.charIDToTypeID(name);
    let ref = new ActionReference(); ref.putProperty(c('Prpr'), s('textKey')); ref.putEnumerated(c('Lyr '), c('Ordn'), c('Trgt'));
    let key = app.executeActionGet(ref).getObjectValue(s('textKey'));
    let old = key.getList(s('textStyleRange')), ranges = new ActionList(), output = '';
    let defaultStyle = old.getObjectValue(0).getObjectValue(s('textStyle'));
    for (let i = 0; i < plan.length; i++) {
        let ch = plan[i], base = defaultStyle;
        for (let j = 0; j < old.count; j++) {
            let r = old.getObjectValue(j);
            if (ch.source >= r.getInteger(s('from')) && ch.source < r.getInteger(s('to'))) { base = r.getObjectValue(s('textStyle')); break; }
        }
        let style = cloneActionDescriptor(base);
        let size = (<ArtLayer>app.activeDocument.activeLayer).textItem.size.as('pt');
        if (base.hasKey(s('size')) && base.getUnitDoubleValue(s('size')) > 0) {
            size = base.getUnitDoubleValue(s('size'));
            if (base.getUnitDoubleType(s('size')) === c('#Pxl')) size = size * 72 / app.activeDocument.resolution;
        }
        if (ch.scale !== undefined) {
            // Explicit point sizes avoid Photoshop's stale implied size after
            // scaling a mixed-size line, while retaining the original formula.
            style.putUnitDouble(s('size'), c('#Pnt'), size * ch.scale / 100);
            style.putUnitDouble(s('impliedFontSize'), c('#Pnt'), size * ch.scale / 100);
            style.putDouble(s('horizontalScale'), 100); style.putDouble(s('verticalScale'), 100);
        }
        if (ch.font) { style.putString(s('fontPostScriptName'), ch.font); style.putString(s('fontName'), 'Adobe Fan Heiti Std'); }

        if (ch.tracking !== undefined) style.putInteger(s('tracking'), Math.round(ch.tracking));
        if (ch.leading !== undefined) {
            style.putBoolean(s('autoLeading'), false); style.putUnitDouble(s('leading'), c('#Pnt'), size * (vertical ? ch.leading : 1.12));
            style.putUnitDouble(s('impliedLeading'), c('#Pnt'), size * (vertical ? ch.leading : 1.12));
        }
        let range = new ActionDescriptor(); range.putInteger(s('from'), output.length); output += ch.text;
        range.putInteger(s('to'), output.length); range.putObject(s('textStyle'), s('textStyle'), style); ranges.putObject(s('textStyleRange'), range);
    }
    key.putString(s('textKey'), output); key.putList(s('textStyleRange'), ranges);
    let set = new ActionDescriptor(), target = new ActionReference(); target.putEnumerated(c('Lyr '), c('Ordn'), c('Trgt'));
    set.putReference(c('null'), target); set.putObject(c('T   '), c('TxLr'), key); app.executeAction(c('setd'), set, DialogModes.NO);
}
}
