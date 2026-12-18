# Money

One unit is kept in every save and twenty currencies are read from it.

## The unit

A career stores every balance, wage, price and fee as a whole number of luma, and one luma is
one pound sterling. That is why a manager who takes a job in Lagos keeps the money he earned in
London: nothing is converted in the save, and nothing is converted in the arithmetic. The
currency layer is a display layer, so an existing save keeps its figures and simply reads them
in the money of the country it is played in.

## The countries

| Country | Code | Symbol | Units per luma | Written |
| --- | --- | --- | --- | --- |
| England | GBP | £ | 1.00 | £1,200 |
| United States | USD | $ | 1.29 | $1,548 |
| France, Spain, Germany, Italy, Netherlands, Portugal | EUR | € | 1.19 | €1,428 |
| Poland | PLN | zł | 5.35 | 6,420 zł |
| Turkey | TRY | TL | 65.40 | 78,480 TL |
| Brazil | BRL | R$ | 7.73 | R$9,276 |
| Argentina | ARS | AR$ | 2,050 | AR$2,460,000 |
| Colombia | COP | COL$ | 4,170 | COL$5,004,000 |
| Mexico | MXN | MX$ | 25.40 | MX$30,480 |
| Japan | JPY | ¥ | 205 | ¥246,000 |
| Saudi Arabia | SAR | SR | 4.82 | SR 5,784 |
| Ghana | GHS | GH¢ | 15.35 | GH¢18,420 |
| Nigeria | NGN | NGN | 1,785 | NGN 2,142,000 |
| Egypt | EGP | E£ | 70.60 | E£84,720 |
| Kenya | KES | KSh | 169 | KSh 202,800 |

Rates are a rounded snapshot of mid-market rates against sterling dated **25 November 2026**,
not a live feed. They live in one table at the top of `src/currency.js`.

The symbols are the ones the game's own fonts can draw. The cedis sign (₵), the naira sign (₦)
and the lira sign (₺) are missing from the bundled Inter subset, and a missing glyph in the
middle of a wage renders as an empty box, so Ghana is written **GH¢**, Nigeria **NGN** and
Turkey **TL** — the forms people actually write. A test refuses any symbol outside
`£ € $ ¥ ¢ ł` and letters.

## Where the country comes from

`TLCurrency.nationOf(save)` reads, in order: the country the manager last posted to
(`lastPost.nation`), the club's country, then the manager's own country. `TLManagerLife.activate`
sets that as the currency for the session every time a career is opened, so every screen — the
desk header, the finance page, the mail, the club statement — reads the same money.

The onboarding is the one place there is no career yet, so it names the country explicitly:
it uses the chosen club’s country for a takeover, and the manager’s starting country otherwise.
Changing **Starting Country** also updates the manager’s city and district. A cross-border
relocation quote shows the cost in the destination currency and, if different, in the currency
of the current wallet for comparison.

## Old writing

Reports, mail and archive pages written before the world had twenty currencies contain amounts
in the old universal unit (`L1,200`). `TLLuma.inText` converts those labels at display time to
the currency being read, and leaves amounts already stated in a country's money alone. The
number is never changed: a luma is a pound, so the amount is true.
