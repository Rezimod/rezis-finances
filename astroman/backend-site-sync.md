# Backend change for live website stock (Apps Script, private)

The backend script (`Code.gs`) is not in this repository, so this change has to be pasted into it by hand and deployed as a
new version. Until then the site keeps working as before (the twice-a-day in stock / out of stock run).

## What Mars now sends

`site_sync` can now carry the numbers Mars computed:

```js
{action:'site_sync', stock:[{b:'1211', wooId:12345, q:2, hidden:false}, …], auto:true}
```

- `q` is what can be sold now: store + warehouse together, every order that isn't cancelled already off, never below 0
  (`availQ` in `index.html`). `q:null` is a made-to-order product (star maps, registries): keep it in stock.
- Mars sends it when **Sync now** is pressed, and, when "Also update the site within minutes" is switched on, about two
  minutes after any order, cancel, receipt or count change, only when a number changed.

## What `site_sync` should do with it

```js
function siteSync_(body){
  const list = Array.isArray(body.stock) ? body.stock : computeStockFromSheet_(); // fall back to the scheduled run
  let updated = 0, outofstock = 0;
  const batch = list.filter(o => o.wooId).map(o => {
    const p = { id: o.wooId };
    if (o.q === null) { p.manage_stock = false; p.stock_status = 'instock'; }
    else { p.manage_stock = true; p.stock_quantity = o.q; p.stock_status = o.q > 0 ? 'instock' : 'outofstock'; }
    if (p.stock_status === 'outofstock') outofstock++;
    return p;
  });
  for (let i = 0; i < batch.length; i += 100) {             // WooCommerce batch endpoint takes up to 100 per call
    wcPost_('products/batch', { update: batch.slice(i, i + 100) });
    updated += Math.min(100, batch.length - i);
  }
  return { updated, outofstock };
}
```

For the scheduled twice-a-day run (no `stock` in the body), compute the same number Mars does, per product:

```
store     = qs (or q) − every non-void pos line since countedAt + 'receive' shift lines since countedAt
warehouse = qw − 'receive' lines with from:'wh' since max(qwT, qwAt)
available = mto ? max(0, store) : max(0, store + warehouse)
```

Do not floor the store at 0 before adding the warehouse: an order sent from the warehouse without a receipt makes the store
negative, and that shortfall has to come off the warehouse.

Note: `manage_stock = true` with a quantity means WooCommerce will also lower the number itself when a site order comes in,
and Mars overwrites it with its own number on the next push. That's intended: Mars stays the one source of truth.
