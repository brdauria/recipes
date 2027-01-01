# Le ricette di Bernardo

Il sito è online [qui](https://brdauria.github.io/recipes/).

È un sito statico: nessuna compilazione, nessuna libreria. Per provarlo in locale:

```bash
python3 -m http.server 8123
```

## I dati

- `data/recipes.json`: le ricette
- `data/ingredients.json`: gli ingredienti (nome, foto, unità, decimali da mostrare).
  `group` unisce le varianti dello stesso ingrediente (acqua fredda, tiepida…) quando si calcola il totale
- `data/tools.json`: gli strumenti, divisi in gruppi (impastatrici e teglie)

### Aggiungere una ricetta

```json
{
  "id": "pizza-in-teglia",
  "name": "In teglia",
  "description": "Pizza in teglia con alta lievitazione",
  "image": "images/products/pizza_in_teglia.jpg",
  "source": "https://…",
  "yield": {"quantity": 1, "unit": ["teglia", "teglie"], "unitWeight": 700},
  "percentOf": "farina",
  "ingredients": [
    {"ingredient": "farina-caputo-rossa", "percent": 100, "base": true},
    {
      "ingredient": "acqua-fredda",
      "percent": 80,
      "role": "hydration",
      "options": [60, 80, 90]
    },
    {"ingredient": "sale", "percent": 2.5}
  ]
}
```

- **`percent`**: percentuale sul peso dell'ingrediente di riferimento, indicato con `"base": true`.
  Se gli ingredienti di riferimento sono più d'uno (due farine), le loro percentuali sommano a 100.
- **`percentOf`**: il nome del riferimento mostrato nella pagina (`farina`, `patate`…).
- **`yield`**: dose standard. Il peso totale è `quantity × unitWeight` grammi; `unit` è singolare e plurale.
- **`"role": "hydration"`**: indica la riga dell'acqua che determina l'idratazione. È quella che aumenta
  quando uno strumento o un ingrediente alternativo aggiunge `hydration`.
- **`options`** (facoltativo): i pulsanti dell'idratazione, sempre a parità di peso totale. Sono valori
  **finali**: 80 vuol dire 80%, con qualsiasi strumento e lievito. Il pulsante «base» si aggiunge da solo
  e mostra il valore consigliato, supplementi compresi. Se l'acqua è divisa in più fasi, i valori sono il
  totale: varia solo la riga con `role`, le altre restano fisse (con 35% nella biga, 80 mette 45% nel
  rinfresco), quindi ogni opzione deve superare la parte fissa.
- **`alternatives`** (facoltativo): ingredienti che possono sostituire quello della riga, ognuno con la
  sua `percent`, a parità di peso totale. `label` è il nome sui pulsanti; `hydration` (facoltativo) sono
  i punti di idratazione che l'alternativa aggiunge:

  ```json
  {
    "ingredient": "lievito-fresco",
    "label": "Fresco",
    "percent": 0.174,
    "alternatives": [
      {"ingredient": "lievito-madre", "label": "Madre", "percent": 4.55, "hydration": 7}
    ]
  }
  ```
- **`tools`** (facoltativo): i gruppi di strumenti da mostrare, per esempio `["teglia", "impasto"]`.
- **`phase`** (facoltativo): raggruppa gli ingredienti per fase (`Biga`, `Rinfresco`).
  Lo stesso ingrediente può comparire in più fasi.
- **`extras`** (facoltativo): quantità fuori dal peso dell'impasto, come l'acqua della pentola.
  `amount` è riferito alla dose standard. Con `phase` compaiono in quella fase (una bacca di vaniglia),
  altrimenti in una sezione a parte.
- **`source`** (facoltativo): link alla ricetta originale.

### Strumenti

Le percentuali delle ricette sono quelle dell'impasto **a mano**. In `data/tools.json` ogni
strumento può avere `hydration`: i punti di idratazione che aggiunge al valore base, a parità
di peso totale (72% a mano diventa 77% con `"hydration": 5`). `default` è lo
strumento preselezionato.

Una teglia ha invece `weight`: i grammi di impasto per una teglia, che sostituiscono
`unitWeight` della ricetta e quindi cambiano il peso totale. I pesi di Quadrata e Ooni sono
calcolati dalla teglia del forno, in proporzione alla superficie (830 g su 40 × 32 cm
interni, circa 0,65 g/cm²) e arrotondati a 5 g: per una pizza più alta o più sottile basta cambiarli.

Ogni strumento può avere anche `description`, `image` e `size` (`length`, `width`, `depth`,
in centimetri, misure interne): il sito per ora non li mostra.

## Crediti delle immagini

- Cornetti all'italiana e uovo: foto CC0 di personalgraphic.official
  ([cornetto](https://www.flickr.com/photos/198895458@N04/53097224506),
  [uovo](https://www.flickr.com/photos/198895458@N04/53097625440)).
- Burro Sterzing Vipiteno e Burro Beppino Occelli: foto da Open Food Facts, adattate, licenza
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.it)
  ([Vipiteno](https://world.openfoodfacts.org/product/80115748),
  [Occelli](https://world.openfoodfacts.org/product/8000239000002)).
