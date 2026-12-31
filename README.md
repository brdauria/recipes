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
  "name": "Pizza in teglia",
  "description": "In teglia con alta lievitazione",
  "image": "images/products/pizza_in_teglia.jpg",
  "source": "https://…",
  "yield": {"quantity": 1, "unit": ["teglia", "teglie"], "unitWeight": 700},
  "percentOf": "farina",
  "ingredients": [
    {"ingredient": "farina-caputo-rossa", "percent": 100, "base": true},
    {
      "ingredient": "acqua-fredda",
      "percent": 80,
      "adjust": {"label": "Idratazione", "options": [60, 90]}
    },
    {"ingredient": "sale", "percent": 2.5}
  ]
}
```

- **`percent`**: percentuale sul peso dell'ingrediente di riferimento, indicato con `"base": true`.
  Se gli ingredienti di riferimento sono più d'uno (due farine), le loro percentuali sommano a 100.
- **`percentOf`**: il nome del riferimento mostrato nella pagina (`farina`, `patate`…).
- **`yield`**: dose standard. Il peso totale è `quantity × unitWeight` grammi; `unit` è singolare e plurale.
- **`adjust`** (facoltativo): pulsanti per cambiare la percentuale a parità di peso totale.
  Il valore base si aggiunge da solo. Se l'ingrediente è diviso in più fasi, le opzioni
  indicano il **totale** e `adjust` va sulla riga che deve variare: le altre restano fisse
  (con 35% nella biga, l'opzione 80 mette 45% nel rinfresco). Ogni opzione deve quindi
  superare la parte fissa.
  Senza `options` non compaiono pulsanti, ma la riga è comunque quella su cui agiscono gli strumenti.
- **`tools`** (facoltativo): i gruppi di strumenti da mostrare, per esempio `["teglia", "impasto"]`.
- **`phase`** (facoltativo): raggruppa gli ingredienti per fase (`Biga`, `Rinfresco`).
  Lo stesso ingrediente può comparire in più fasi.
- **`extras`** (facoltativo): quantità fuori dal peso dell'impasto, come l'acqua della pentola.
  `amount` è riferito alla dose standard.
- **`source`** (facoltativo): link alla ricetta originale.

### Strumenti

Le percentuali delle ricette sono quelle dell'impasto **a mano**. In `data/tools.json` ogni
strumento può avere `hydration`: i punti di idratazione che aggiunge alla riga con `adjust`,
a parità di peso totale (72% a mano diventa 77% con `"hydration": 5`). `default` è lo
strumento preselezionato.

Una teglia ha invece `weight`: i grammi di impasto per una teglia, che sostituiscono
`unitWeight` della ricetta e quindi cambiano il peso totale. I pesi di Quadrata e Ooni sono
calcolati dalla teglia del forno, in proporzione alla superficie (830 g su 40 × 32 cm
interni, circa 0,65 g/cm²) e arrotondati a 5 g: per una pizza più alta o più sottile basta cambiarli.

Ogni strumento può avere anche `description`, `image` e `size` (`length`, `width`, `depth`,
in centimetri, misure interne): il sito per ora non li mostra.
