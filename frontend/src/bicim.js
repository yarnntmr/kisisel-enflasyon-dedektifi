export function yuzde(sayi) {
  return sayi.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function tl(sayi) {
  return sayi.toLocaleString("tr-TR", { maximumFractionDigits: 0 }) + " TL";
}

const AYLAR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

export function ayAdi(donem) {
  return AYLAR[Number(donem.slice(5, 7)) - 1];
}