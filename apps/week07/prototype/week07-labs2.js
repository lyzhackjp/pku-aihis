/* 第七周，现场校验与回放共用。候选，未经教师确认。 */
(() => {
  'use strict';
  function rules(persons, text) {
    const out = []; const ageM = text.includes('年六十七');
    for (const p of persons || []) {
      const off = p.offices || [];
      if (p.death_year != null) off.forEach((o) => { if (o.year != null && o.year > p.death_year) out.push([p.name, `任官 ${o.title} ${o.year} 晚于卒年 ${p.death_year}`]); });
      if (p.birth_year != null && p.death_year != null && ageM && p.name === '王珪' && p.death_year - p.birth_year + 1 !== 67) out.push([p.name, `生卒 ${p.birth_year}—${p.death_year} 与原文“年六十七”不合（应差 66）`]);
      if (p.birth_year != null) off.forEach((o) => { if (o.year != null && o.year < p.birth_year + 15) out.push([p.name, `任官 ${o.title} ${o.year} 在生年 ${p.birth_year} 后不到 15 年`]); });
      if (p.birth_year === 0 || p.death_year === 0) out.push([p.name, '年份为 0：用不可能的值充当“没有”']);
      const counts = new Map();
      for (const {year} of off) if (year != null) counts.set(year,(counts.get(year)||0)+1);
      for (const [year,n] of counts) if (n>=4) out.push([p.name, n+' 项任官同为 '+year+' 年，疑为填充']);
    }
    return out;
  }
  window.W7L.rules = rules;
})();
