# Astroman Finance

The finance desk for Astroman: sales, expenses, profit and loss, products, imports, and monthly reports.

**Live:** https://rezimod.github.io/rezis-finances/astroman/

This folder holds only the app. It contains **no business data**. All records are stored in the owner's private Google account through a Google Apps Script backend, and the app only gets them with the owner's secret key, which is entered once on each device. The backend script is kept private and is not in this repository.

## Speed and safety

- Records are cached on each device, so the app opens instantly; afterwards it fetches only what changed.
- Every change sits in an outbox on the device until Google confirms it. Closing the page, losing the connection or a Google error does not lose it; it is retried until it is saved.
- Sales come from the order sheet. Each month is its tab in the sheet; the typed date only sets the day, so a mistyped month (14.11 in the October tab) still counts in October. New orders are pulled in automatically whenever the app is open (at most every 15 minutes), and “Sync now” makes every month of this year match the sheet in one press.
- The backend keeps a permanent log of every change (sheet `log`) and copies the data sheet to the Drive folder "Astroman Finance backups" every night, keeping 90 days.

## Delivery and online orders (from December 2026)

Every sale goes into the register — shop, Wolt/Glovo and delivery orders alike — and the order sheet is no longer typed.

- **On the register**: pick the products → გადახდა → switch on **🛵 მიწოდება**. Paste the customer's message and the phone, name and address fill in by themselves; a phone that bought before fills the name and last address. The delivery fee (0 / 7 / 10 / 15 ₾ or typed) is added to the total and kept apart as `ship`. Courier cash (`cod`) and transfers still to come (`pending`) are saved as unpaid and never count as cash in the drawer.
- **🛵 შეკვეთები** (header): open orders with their status — ახალი → გამზადებული → კურიერთან → ჩაბარებული — “თანხა მივიღეთ” when the money arrives, a one-tap copy for the courier, and cancel with a reason. Orders not delivered after 2 days or unpaid after 5 turn red.
- A delivery order is an ordinary `pos` record with `dl: {name, phone, addr, fee, st, log[]}`, `paid` and `ship`; status and payment changes overwrite the same record (like a void), so the backend needed no change.
- **Mars**: from `cfg.regFrom` (default `2026-12`) each month's sales are built live from the register instead of the sheet; earlier months still come from the sheet. Open and unpaid delivery orders show under *Needs attention*. The sheet-vs-register check now compares every sheet order of the day, not only “ფილიალი”.
- **Shifts**: a shift left open from an earlier day is closed at 20:30 of that day when the consultant next logs in (cash counted then), and Mars counts old overnight shifts only to 20:30.
- Tests: `node astroman/tools/check-delivery.mjs` (fake backend, needs Playwright).

## Orders, customers and the payment check (Mars → Orders)

- **New order**: the order sheet's columns as a form — type (🏪 Shop, 🛵 Delivery, Wolt, Glovo, Extra.ge), date, phone, name, address (paste the customer's message to fill them), products from the catalog with quantity and price, delivery fee, payment and status. Saved as a `pos` record with `src:'mars'`, so it shows on the register's 🛵 შეკვეთები board and moves stock like a register sale.
- **Orders**: every order of the month — register, Mars and imported — with type, customer, address, payment, amount and status; filters for type, open, unpaid and cancelled; click to change the status, payment, address or to cancel.
- **Customers**: one record per phone, built from every order sheet (the main sheet with its hidden tabs, the 2021–22 sheets and the courier's monthly sheets; the schools list is left out; courier rows of other shops are skipped) and topped up live from the orders. Stored as `shift` records of kind `custdb` (250 customers each) because that collection is the one the register can read — so a phone typed on the register fills the name and last address too. “↻ Rebuild from the sheets” reads them again.
- **Import from sheet**: brings a month in from the order sheet. Rows already rung on the register (same amount, same or next day; several rows that add up to one sale count too) are not added again — they only give the register sale its phone and address. Rows cancelled in the sheet but sold on the register are listed to check. Importing twice adds nothing. Ticking the box moves the sales book for that month onto the register (`cfg.regFrom`).
- **Payment check**: bank imports now keep the incoming payments (`bankin`, never counted as income). Orders paid by card terminal, BOG/TBC transfer, installments and transfers still to come are matched to them by amount and date (terminal payments net of the bank's fee); Wolt, Glovo, Extra.ge, courier cash, cash and the personal account are left out. Shows orders whose money never arrived, bank money with no order, and platform/courier payouts apart.
- **Register**: the payment screen starts with an explicit choice of what kind of sale it is, in a coloured bar (blue shop, orange delivery…); only that kind's payment methods are offered and only delivery/Extra ask for an address. The kind of sale shows on the done screen, today's history, the receipt and the orders board.

## Manager profile on the register

People on the register (Mars → Store sales → Register setup) are Consultants or Managers. A manager logs in with their PIN and rings up sales without being asked to start a shift: if a consultant's shift is open on that computer the sale joins it (so cash still counts in the drawer), otherwise it is saved without a shift and the pay screen warns that cash taken then is outside the drawer count. Manager sales carry `mgr: true`; managers are labelled in the staff table, can fix product prices and counts, and can close a forgotten shift or leave it for later. Test: `node astroman/tools/check-manager.mjs`.

## New online orders on the register

An online order typed in Mars (or on another computer) puts a card over the register that cannot be closed or clicked past: the customer, phone, address, products, payment and total, with three answers — 👀 ვნახე (seen), 📦 გამზადებულია (packed), 🛵 კურიერმა წაიღო (picked up). The answer is saved on the order (`dl.seen {at, by}` and the status), so every register clears and Mars shows who saw it. Several new orders come one after another. Orders made on the register itself, and orders imported from the sheet, count as seen. On the 🛵 board any status can be tapped (also back), “ყველა” lists every order of the last 90 days with search, and a manager can edit customer, address, quantities, prices, delivery fee and payment.

In Mars, Orders opens with a dashboard (totals, orders per day by type, money by type, the delivery pipeline — tap a step to list those orders — best sellers and best customers) above the list, and any order — register, Mars or sheet — can be edited in full: products, quantities, prices, added products, discount, delivery fee, date, type, payment, paid, status, customer; cancelled orders can be restored. Order-type colours are the validated categorical slots 1–5 for dark and light.

## Prices typed by hand, profit and the open-orders strip

- A price typed differently from the catalog (a Wolt/Glovo/Extra price, a discount) is kept on the sale and marked “✎ 400 ₾ · catalog 355 ₾” in Orders. In months kept on the register, gross profit is each piece's own catalog cost against the price it was really sold for; only lines with no known cost (e.g. imported sheet rows) use the cost ratio. The order editor shows the profit of that order.
- In Mars → New order, a Wolt, Glovo or Extra.ge order takes an item at the last price it was sold for on that platform.
- The register's sale screen shows a strip with the open online orders (name, status, unpaid); closing a shift first lists the open online orders and asks to look at them or to close anyway.

## Optimo control center

A separate page (Store → Optimo) for Optimo exports: sale history for any period and the stock items list. It shows top items, profit after cost and VAT, stock value, a shopping list sized to the months of stock you want, counts to fix, and money stuck in slow stock. It is stored in its own collection and does not change the profit and loss.

## Imports

Follows the real flow: supplier orders → a forwarder's warehouse → one shipment → Tbilisi.

- **Invoice upload**: drop a supplier invoice (text PDF or Excel) and it becomes one order: every position is a product line with its quantity and price, and the supplier, invoice no., date, currency, platform fee and shipping fill in. The lines are checked against the invoice total. Scanned PDFs have no text, so their products are typed.
- **Merge**: older records that hold one product each (and orders) from the same invoice can be ticked on the Orders tab and merged into one order; their payments move with them and freight/customs stay on the shipment.
- **Orders**: one per supplier invoice (Alibaba, 1688, Bresser…), with every product, quantity, price and optional weight, the platform fee and any delivery to the agent, in USD, EUR, CNY or GEL. Products can be linked to Optimo by barcode.
- **Shipments**: tick the orders that travel together and put them in one shipment with its forwarder (land, air or sea). Track it from *At the agent* → *On the way* → *In customs* → *Arrived*; each step records its date.
- **Costs**: freight (any currency), customs duty, import VAT, transport to the store and other costs. Freight and transport are split by weight (or value or pieces), customs and VAT by customs value, giving the **landed cost of each product**, compared with the Optimo cost.
- **Payments**: drop a receipt (a bank or Alibaba PDF is read automatically) or link a payment already imported from the bank. Each payment is an expense; the rate actually paid becomes the order's rate. A receipt payment is not imported again from the bank statement.
- Orders are stored in the `ships` collection with `kind: "order"`; older shipments with goods entered directly keep working.


## Available to sell, on the way and the website (Dec 2026)

- **Available to sell** = store + warehouse together (`availQ`). Every order that isn't cancelled already comes off the store count when it's entered, whatever its delivery status, so nothing is taken off twice. When an order leaves from the warehouse without a receipt, the store goes below zero; the totals now take that shortfall off the warehouse (`splitQ`) instead of counting the store as 0 and the warehouse in full. The product window shows **გასაყიდად** (or **ზედმეტად გაყიდული** when below zero).
- **Register receipts**: choosing **სხვა** for products the system shows in the warehouse now asks whether they came from the warehouse, and goes on as "other" only with a note saying where from. "Other" never lowers the warehouse, so a wrong choice left phantom warehouse units.
- **On the way**: a shipment can have an **Expected arrival** date. Without one, Mars estimates it from the same forwarder's past trips (median days shipped → arrived, same mode when known) and shows it on the shipment, on the On the way list and in the product window.
- **Website**: Sync now sends each product's available-to-sell number with `site_sync`, and "Also update the site within minutes" pushes it about two minutes after any change while Mars is open. The backend has to use the list; see [backend-site-sync.md](backend-site-sync.md).

## Store register (astroman/store/)

A point-of-sale page for the shop, in Georgian, modelled on Optimo: the consultant picks their name and PIN, taps products (with the pictures from astroman.ge), takes cash or a card terminal, prints a non-fiscal receipt, opens and closes shifts, and voids mistakes. Every sale is saved to the same Google backend within seconds and shows up on the owner's **Store sales** page here (live, history, best sellers, shifts, cash in the drawer).

- The register connects with its **own key** (`POS_KEY` in the backend script). With that key the backend only answers `pos_since` (catalog without costs, recent sales and shifts, consultants) and `pos_write` (new sales and shifts, never deletes). Costs, expenses and the books never reach the shop computer.
- The catalog (`catalog` collection) is built from the Optimo stock list plus website pictures; manage it under Store sales → Catalog ("Update from Optimo list", "Pick pictures", "Add product").
- Consultants, PINs, the receipt header and the device link live under Store sales → Register setup.
- Works offline: the app shell and pictures are cached on the device, sales wait in an outbox until Google confirms them.
- Installing on the shop's Windows PC: see [store/README.md](store/README.md).

## Phone

Mars and the register are built for an iPhone held in one hand (tested at 390×844):
- nothing scrolls sideways; the strip under the clock is always covered;
- the bottom tab bar steps aside while you type and snaps back to the bottom edge after the keyboard closes (fixes the iOS "bar floating mid-screen" bug);
- buttons, filters and tabs are at least 40px tall, text is at least 12px;
- the Orders and Customers lists turn into one card per order/person;
- the register header shrinks to icons, the sale screen stacks products over the cart and keypad, and the pay and orders screens use one column.
Test: `node astroman/tools/check-phone.mjs`.

## Wolt · Glovo · Extra.ge commission

The platforms keep 18% of the goods on every order (the delivery fee is left out). Change the rate per platform under Settings → Platform commission.
- Each order's profit (order window, Orders page) is shown after the platform's share.
- Every month gets an automatic "Wolt · Glovo · Extra fees" running cost. If fees for that month were already entered (an invoice, the bank), only the missing part is added, so nothing is counted twice.
Test: `node astroman/tools/check-platform.mjs`.

## Part cash, part card

On the register's pay screen, under the payment methods, there's one button "₾ + 💳 ნაწილი ნაღდით, ნაწილი ტერმინალით ან გადარიცხვით" (shop sales only).
The consultant types the cash part and must choose how the rest was paid: terminal, BOG, TBC or Rezi's personal account. Saved as `pay:'split'` with `parts:{cash, pos|bog|tbc|personal}`; the parts always add up to the total.
The drawer expects only the cash part; the receipt prints both lines; Mars counts each part under its own method everywhere (every total by payment method goes through `rowPays`) and the sale once in revenue, and the payment check looks for the card/transfer part in the bank. The manager can make or change a split in the Mars order window: cash part and "დანარჩენი".
Tests: `node astroman/tools/check-split-node.mjs` (no browser, needs jsdom) and `node astroman/tools/check-split.mjs`.

## Shipments: delete a product, put arrivals in stock

- Each product row in a shipment's "Cost per product" has a ✕ (tap twice). It deletes that line from the supplier order it came from, so the shipment's costs re-split over what's left.
- Tapping **Arrived** opens "Put the shipment in stock": one switch puts every line in the **Warehouse** or the **Store** (it remembers your last choice), and each line can still go elsewhere or be set to 0. Linked products are matched; an empty box creates a new product at 3× landed cost.
- After that the shipment shows "✓ In stock · N pcs to the warehouse · M to the store" with an **Undo**. Until it's stocked, an arrived shipment shows "Not in stock yet · Put in stock". While in stock, its status can't be moved back.
Test: `node astroman/tools/check-shipstock.mjs`.

## Online orders and the store count

Every order line linked to a product comes off the store count from the moment it's entered (Mars or the register). There's no floor: with nothing on the shelf the store goes below zero, and the next receipt from the warehouse (მიღება on the register) brings it back.
- The order form shows each line's effect: "store 1 → −1", in red when it goes below zero, with how many are in the warehouse.
- A name typed by hand is matched to a product automatically when it's the same name. Otherwise the line shows "not linked to stock · pick"; Save warns once, and a second Save saves it without taking it off stock.
- Orders entered before this (or imported from the sheet) with typed products: the Orders page shows "N product lines aren't linked … Link them", with the right product guessed where the name matches.
Test: `node astroman/tools/check-orderstock.mjs`.

## Register: products on an online order

On the orders board each online order shows its products on the right in a highlighted box ("📦 რა უნდა გაიგზავნოს · N ც."): picture, name in bold, quantity (red when more than one). Tapping a product opens its picture large, with quantity, price, store and warehouse stock; ← / → go through the order's products. The new-order popup shows the pictures too. On a phone the box spans the full width under the customer.
Test: `node astroman/tools/check-ordcard.mjs`.

## Updates reach every device

GitHub lets browsers keep a page for 10 minutes. Both offline workers now always check the page with the server, so a refresh shows the newest version. The register also checks for a new version every 3 minutes (and when its tab comes back to the front) and reloads by itself when nobody is in the middle of a sale. When releasing, bump `BUILD` in store/index.html.

## Corporate orders (owner only)

Company orders, such as an office buying New Year gifts, have their own card on the main screen: **კორპორატიული შეკვეთები**, with the month's total, what is still to be received and the profit.
- **+ ახალი კორპორატიული შეკვეთა**: company, tax ID, invoice number, date, payment due date, supplier, and the products. Each product line has its own price, its own unit cost (empty = the catalog cost) and where the pieces came from: the **warehouse**, the **store**, or **bought for this order** (moves no stock; a name not in the catalog is set to this).
- Saved as unpaid ("მოლოდინში"). Tap the order → **თანხა მოვიდა** with BOG, TBC, the personal account or other when the money arrives. It can be edited, cancelled (tap twice) and restored.
- Stock: warehouse and store lines are written into the catalog numbers (with `qwT` / `countedAt`, like a shipment going into stock), so the register's counts are right too; an edit or a cancel moves only the difference back.
- Sales: the order counts in the month's sales and profit (its own costs), on the day it was made, and shows as its own **კორპორატიული** tile on the Sales page.
- Consultants never see it: the orders are kept in their own `corp` collection, and the register's key only reads sales, shifts and the catalog. The client isn't added to the customer base either.
- Tests: `node astroman/tools/check-corp-node.mjs` (no browser) and `node astroman/tools/check-corp.mjs` (Playwright).

## Summary and the two profits (the star button)

- Three periods: **დღემდე** (this month up to today, today included), the last finished month, and the year up to today. In January the year button is the year that just ended.
- An unfinished month is compared over finished days only: 1–29 against 1–29 of the month before and of the same month a year earlier (`metricsTo`). A cost that comes once a month counts whole whatever day it was paid; an old month kept as one total per cost is shared out over its days.
- Two profits, named the same on the home page, the summary and Finances: **საოპერაციო მოგება** = sales − cost of the goods, **სუფთა მოგება** = what is left after running costs and taxes. For a single day the fixed monthly costs are shared evenly over the days and the rest follows sales (`marsDayProfit`), so the days of a full month add up to the month.
- Bank amounts in the summary are the last confirmed ones with their date, not the running estimate.
- Test: `node astroman/tools/check-recap-node.mjs` (no browser).

## Look (Mars v18, December 2026)

Light and dark share one palette, set at the top of the "Mars v18" block in `index.html`. One meaning per colour: violet = pressable or selected, green = money earned, amber = to do, rose = late or unpaid, aqua = moving. The Today card looks the same in both themes. All motion is off under the device's reduce-motion setting.

## Products page, and the crash guard

- One screen (`vStock`, all classes start with `pz`): the four totals in one line, open on a tap (values, on the way, below zero, imports paid without a list); search, the filter button and + stay in reach while scrolling; then all / in stock / sold out; then the list with two columns, store and warehouse. Category, order, the other filters, missing pictures, duplicates and the import order are behind the filter button.
- Row colours: green = on the shelf, amber = running out (store and warehouse together at the product's minimum, or 2 when it has none), rose = none or below zero. "საწყობშია" = none in the store, some in the warehouse.
- Search, filters and order redraw only `#pzList` (`pzDraw`); the search box is never rebuilt while typing, so the page does not jump and the keyboard stays. What was typed is looked for as it is, in the name and the code; when nothing has it, the same words in any order.
- The list comes in blocks of 30 products; the next block is added while scrolling.
- On Dec 31 the summary page's style `.sm` (fixed, over the whole screen) also matched every small button, `.btn.sm`. Small buttons on products, expenses, profit and loss, store, tools and settings covered the page, and the products page showed one huge "↻ Optimo" button. The style is now `.smPage`. Don't give a page-level block a short class name that is already used as a modifier.
- **Optimo** is under Settings (on a phone: Menu → Optimo): file upload, the monthly report, "↻ მარაგი და ფასები" (stock, prices and costs from the last stock list) and the comparison with the order sheet. The products page has none of it.
- **Crash guard** (`Guard`): the open page and its stage (`render`, `painted`, `open 3 s`, `open 20 s`) are noted on the device and wiped on a normal close, hide or reload. If the note is still there at the next start, Mars opens on the home page, says which page and stage stopped, and stays in calm mode (no animations) until the next version.
- No page keeps its opening animation on after it ends (`backwards`, never `both`, for `.panel`, `.marsCard` and `main`).
- Stock numbers read sold and received pieces through an index by product (`soldBy`, `recvBy`), rebuilt whenever the orders change.
- Test: `node astroman/tools/check-products-node.mjs`, and again with `phone` (no browser, needs jsdom).
- No zooming, on Mars or the register: the viewport is fixed, a finger only scrolls, and on a phone no field is under 16px (the last block of each page's styles). After a style change run `node astroman/tools/check-nozoom-node.mjs`.

## Forms and pop-ups (Mars v19)

Every window is built from the same small parts in `index.html`: `wT` title, `wS` section, `wF` field with its label, `wU` amount with its unit, `wChk` switch, `wFoot` the buttons at the bottom. Their styles are in the "Mars v19" block: fields sit in a two-column grid (`.fg`), are 48px high on a phone and 44px on a computer, and use one font. Use these parts for a new window instead of its own layout. The words are Georgian; what is saved (notes, categories, statuses) stays as it was. The till has a matching block at the end of its own styles.

- Look at the windows on made-up records: serve the repo locally and open `astroman/tools/preview.html?w=ship,order` (`theme=dark`, `width=1280`, `app=store` for the till). `?check=1&width=390` opens every window and lists boxes that overlap, stick out or lose text. It refuses to run on the live address.
