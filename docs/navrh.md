# Dokud tikáme: návrh hry

Pracovní název. Vlastní kooperativní 3D hra pro dva v prohlížeči.

## Scénárista: příběh
Dva lidé se po hádce o to, kdo zase přijde pozdě, probudí zmenšení uvnitř starých věžních hodin.
Hodiny se zastavily a s nimi i čas venku. Spravit je jde jen ve dvou.

- **Kotva**: přemýšlí, než udělá krok. Umí na chvíli zastavit pohyb. Jeho slabina: čekal by donekonečna.
- **Jiskra**: skočí dřív, než se podívá. Umí věci rozhýbat. Její slabina: rozhýbe i to, co neměla.
- **Kukačka**: stará mechanická průvodkyně, která si plete hodiny a dává rady o půl minuty pozdě.

Kapitoly: 1. Kyvadlová šachta (naučit se schopnosti) · 2. Sklad ozubených kol (spoléhat na sebe) ·
3. Ciferník (závod s ručičkami, oba najednou).

## Analytik: co musí hra splnit
- Dva hráči, každý na svém počítači, klávesnice a myš, bez instalace.
- Žádný vlastní server: GitHub Pages a Supabase Realtime.
- Žádná hádanka nejde vyřešit jedním hráčem.
- Obě povahy jsou výhoda: někde vyhrává plán, jinde okamžitá reakce.
- Chyba netrestá: pád vrací na checkpoint, žádné životy.

Rizika: zpoždění mezi hráči u přesně časovaných hádanek (okna aspoň 0,5 s), výkon slabšího
notebooku (jednoduché tvary), uspání nepoužívaného Supabase projektu na tarifu Free.

## Grafik: vzhled
Teplé hodinářské světlo v tmavé šachtě, jednoduché tvary, čitelné siluety.

| Prvek | Barva |
|---|---|
| Pozadí | #1b1622 |
| Dřevo plošin | #8a6a45 |
| Mosaz (cíle, ovládací prvky) | #e0b354 |
| Kotva | #3f8f9b |
| Jiskra | #e8663c |

Pravidlo: co má barvu hráče, ovládá jen ten hráč.

## Koordinátor: plán
| Krok | Obsah | Hotovo, když |
|---|---|---|
| 1 | místnost, dvě postavy, chůze, skok | oba se vidíte a vylezete na poslední plošinu |
| 2 | schopnosti, tlačítka, dveře, pohyblivé plošiny | existuje hádanka, kterou nejde projít sám |
| 3 | 1. kapitola, checkpointy, uložení postupu | 10 až 15 minut hraní |
| 4 | vzhled, zvuky, další kapitoly | |

## Vývojář: technika
Čistý JavaScript bez sestavování, Three.js 0.188.0 a supabase-js 2.121.0 z CDN jsDelivr.
Každý počítá pohyb své postavy a 15× za sekundu posílá polohu; druhá postava se vyhlazuje.
V kroku 2 bude stav sdílených mechanismů řídit jen jeden z hráčů (hostitel).
