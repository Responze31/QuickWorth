# Accuracy test

15 real Google Shopping searches, with each of the 428 listings labelled as right, wrong or unclear before the filters ran on it. `npm run eval` scores the filters against the labels. It uses saved AI answers, so it needs no API keys. `npm run eval -- --live` asks the AI again first.

- `searches/`: 10 searches used to improve the filters, so their score is flattering.
- `unseen/`: 5 searches saved and labelled afterwards, to give a fair score.

## How listings are labelled

`right: true` means a new item, sold at its full price, that is the product searched for. Other colours, bundles with extras and multipacks count as right.

`right: false` covers used and refurbished items, accessories, monthly prices, other models, twin packs with a second product, and versions sold as a separate product, such as Pro, Plus, Kids or Signature Edition.

`right: null` means the title doesn't say enough to tell, such as a missing size. These aren't scored.
