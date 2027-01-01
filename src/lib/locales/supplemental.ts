import { SUPPLEMENTAL as de } from "./de-supplemental";
import { SUPPLEMENTAL as es } from "./es-supplemental";
import { SUPPLEMENTAL as fr } from "./fr-supplemental";
import { SUPPLEMENTAL as id } from "./id-supplemental";
import { SUPPLEMENTAL as it } from "./it-supplemental";
import { SUPPLEMENTAL as ko } from "./ko-supplemental";
import { SUPPLEMENTAL as ms } from "./ms-supplemental";
import { SUPPLEMENTAL as nl } from "./nl-supplemental";
import { SUPPLEMENTAL as pl } from "./pl-supplemental";
import { SUPPLEMENTAL as ptBR } from "./pt-BR-supplemental";
import { SUPPLEMENTAL as ru } from "./ru-supplemental";
import { SUPPLEMENTAL as th } from "./th-supplemental";
import { SUPPLEMENTAL as tr } from "./tr-supplemental";
import { SUPPLEMENTAL as ar } from "./ar-supplemental";
import { SUPPLEMENTAL as uk } from "./uk-supplemental";
import { SUPPLEMENTAL as vi } from "./vi-supplemental";
import { SUPPLEMENTAL as zhTW } from "./zh-TW-supplemental";
import type { SupplementalCopy } from "./supplemental-schema";

export const supplemental = Object.fromEntries(
  (Object.keys(de) as (keyof SupplementalCopy)[]).map(key => [key, {
    de: de[key], fr: fr[key], ko: ko[key], th: th[key], ru: ru[key], "zh-TW": zhTW[key],
    es: es[key], "pt-BR": ptBR[key], it: it[key], vi: vi[key], id: id[key], ms: ms[key],
    tr: tr[key], pl: pl[key], nl: nl[key], uk: uk[key], ar: ar[key],
  }]),
) as {
  [K in keyof SupplementalCopy]: {
    de: SupplementalCopy[K]; fr: SupplementalCopy[K]; ko: SupplementalCopy[K];
    th: SupplementalCopy[K]; ru: SupplementalCopy[K]; "zh-TW": SupplementalCopy[K];
    es: SupplementalCopy[K]; "pt-BR": SupplementalCopy[K]; it: SupplementalCopy[K];
    vi: SupplementalCopy[K]; id: SupplementalCopy[K]; ms: SupplementalCopy[K]; tr: SupplementalCopy[K];
    pl: SupplementalCopy[K]; nl: SupplementalCopy[K]; uk: SupplementalCopy[K]; ar: SupplementalCopy[K];
  };
};
