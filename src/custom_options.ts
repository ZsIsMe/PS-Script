/// <reference path="legacy.d.ts" />

namespace LabelPlus {

export enum OptionTextDirection { Keep, Horizontal, Vertical };
export enum OptionDocTemplate { Auto, No, Custom }; // auto choose preset template/no use template/custom template
export enum OptionOutputType { PSD, TIFF, PNG, JPG, _count };

export class ImageInfo {
    file: string = "";
    matched_file:string = "";
    index: number = 0;
};

export function usesPsdSource(opts: CustomOptions): boolean {
    return !!opts.psdSource && opts.psdSource.trim() !== "";
}

export function psdFilename(filename: string): string {
    let dot = filename.lastIndexOf(".");
    return (dot > 0 ? filename.substring(0, dot) : filename) + ".psd";
}

export class CustomOptions {

    // ------------------------------------ not saved options
    source: string = ""; // images source folder
    psdSource: string = ""; // nonempty selects PSD import instead of the image/template pipeline
    target: string = ""; // images target folder
    overlayManualSource: string = ""; // overlay manual images source folder
    lpTextFilePath: string = ""; // path of labelplus text file
    imageSelected: ImageInfo[] = []; // selected images
    groupSelected: string[] = [];  // selected label group

    // ------------------------------------ saved options
    docTemplate: OptionDocTemplate = OptionDocTemplate.Auto; // image document template option
    docTemplateCustomPath: string = "";  // custom image document template path

    outputType: OptionOutputType = OptionOutputType.PSD; // output image file type
    ppi: number = 72; // positive = enabled; negative = disabled but remember the value; 0 = disabled
    alternateLigatures: boolean = true;
    oldStyle: boolean = false;
    antiAlias: number = 0; // 0 = unset; 1..5 = None/Sharp/Crisp/Strong/Smooth; negative = disabled but remembered
    ignoreNoLabelImg: boolean = false; // ignore images with no label
    noLayerGroup: boolean = false; // do not create group in document for text layers
    notClose: boolean = false; // do not close image document
    centerAlign: boolean = false; // 是否居中对齐
    useMeoFontSize: boolean = false; // 是否使用 Meo JSON 中的字體大小和方向
    verticalRomanChars: string = "?!"; // 直排文字中要套用「標準直立」的字符列表
    tateChuYokoPatterns: string = "!!|!?|?!|??"; // 直排時自動匹配並套用「直排內橫排」的文本片段
    tsumeChars: string = "「」"; // 套用「比例間距 / Tsume」的字符列表（直排/橫排都生效）；空字串=停用
    tsumePercent: number = 80; // 比例間距百分比，10~90（對應 Photoshop mojiZume 0.10~0.90）

    font: string = ""; // set font if it is not empty
    fontSize: number = 0; // set font size if it is not 0
    textLeading: number = 0; // set auto leading value if neq 0, unit is percent
    textReplace: string = ""; // run text replacing function, if the expression is not empty
    outputLabelIndex: boolean = false; // if true, output label index as text layer
    textDirection: OptionTextDirection = OptionTextDirection.Keep; // text direction option

    actionGroup: string = ""; // action group name
    dialogOverlayLabelGroups: string = ""; // the label groups need dialog overlay layer, split by ","
    dialogOverlayTolerance: number = 16; // dialog overlay tolerance
};

} // namespace LabelPlus
