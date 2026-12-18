# Founding a club abroad

A manager on **Start Your Own Club** can open **Club founding** before registering a club, compare destinations, and relocate. This does not require setting the destination as the manager's original country at character creation.

## Design the club

In **Club founding → Create your club**, choose the club name, nickname, home town and proposed ground name. Build a crest from shapes, backgrounds, symbols, initials and colours, then choose shirt, trim and shorts/socks colours and patterns for the home, away and third strips. The preview updates as you work and the career keeps a local draft even outside the filing window.

Submitting freezes the design for the hearing. An approved club keeps it in the club profile, registration office and matches. The ground name carries onto a stadium lease or purchase, but choosing a name does not provide a venue. Paperwork, filing fees, the hearing and league entry still apply.

## The move

1. Pick a destination. The quote gives the capital-to-capital route, household size, preparation time, and an itemised personal cost. It shows the total in both currencies.
2. File the simulated travel papers: identity documents, permission to live and work or operate the club, and evidence of funds and accommodation. Filing and booking are separate payments. A visitor permission is not treated as permission to operate a club. For example, the [UK's official visitor rules](https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-v-visitor) distinguish meetings and other permitted visits from work or running a business.
3. Wait for the scheduled clearance. Work and save while the paperwork is pending. Cancel before booking if plans change; the paperwork cost is not refunded. An existing club job, outstanding founding application, current scouting trip or locally owned property can prevent a move.
4. Book and advance the calendar. The itinerary shows check-in, departure and arrival in the relevant time zones. The move changes the local district and wallet display, but keeps the manager's original home country and stored balances. Prepaid temporary accommodation is followed by rent. A local side job or kit stall does not transfer.

Costs and itineraries use game estimates, not airline fares or current immigration fees. The game does not infer real eligibility from the manager's home country. Real passport, transit, dependent, residency, occupational and business requirements vary. The founding trip is distinct from the separate scouting trip and a move for an existing-club appointment.

## Local club rules

The in-game handbook is backed by `src/founding-rules.js`. Each country has a source link, local office, entry route, document preparation, filing fee, minimum reserve and review timing. Fees, processing and dates are game values unless a source is explicitly described. Ghana's fee is modelled on the cited grassroots directive and converted from GH¢10,000 to the nearest game accounting unit; it is not a claim about what a district will currently charge. The documents are simulated without collecting any real identity data.

| Country | Typical real-world starting route | What makes the local file different |
| --- | --- | --- |
| England | County or local grassroots league | County FA and league, officials, ground and insurance |
| Ghana | Regional Division Three | District to regional to GFA approval, vacancy and incorporated club; 18 players for entry |
| France | District amateur league | Declared association and district, regional league and FFF affiliation |
| Germany | District amateur league | Club register, state association through its football district, and ground permission |
| Spain | Territorial amateur league | Sports entity register and autonomous federation |
| Italy | Provincial or regional amateur league | FIGC regional committee, founding deed, directors, ground and LND route |
| Netherlands | KNVB amateur competition | Notarised statutes and multi-team membership preparations |
| Portugal | Lowest district or regional division | FPF application through the association for the registered office, members and venue |
| Poland | Regional amateur league | WZPN affiliation leading to PZPN membership, regional licensing |
| Turkey | Local amateur league | Local competition application and TFF amateur licensing; exact new club admission varies |
| Brazil | State federation competition | State affiliation before CBF registration |
| Argentina | Local affiliated league | Nonprofit civil association and local affiliation in the Consejo Federal route; the Buenos Aires direct-affiliation structure is not reproduced |
| Colombia | Departmental amateur league | Municipal sporting recognition and departmental affiliation, separate from professional membership |
| Mexico | State amateur competition | State amateur association, distinct from professional FMF affiliation |
| United States | Local adult amateur league | Local league and USASA state affiliate where applicable; not an automatic route to an MLS place |
| Japan | Prefectural senior amateur league | Prefectural approval and JFA Category 1 KICKOFF registration |
| Saudi Arabia | Regional Fourth Division | Ministry of Sport private club licence and SAFF membership |
| Nigeria | State amateur league | State or FCT FA, corporate paperwork and management structure |
| Egypt | Regional Fourth Division | Regional league and player registration; the regional new club checklist is a game abstraction |
| Kenya | County league | Club constitution and registration certificate, FKF membership |

## League entry in Touchline

**A founding licence is not a league place.** Complete the local paperwork and hearing first, then file league entry and meet the squad deadline. You can file before the squad is complete and recruit up to the final check. After a rejected hearing, an applicant has one extra chance to revise and refile before the league window opens.

**Last-place rotation.** An admitted founder plays directly in the existing top division. The club at the bottom of the previous league table sits out for one season. When the founder keeps their place, the club that sat out returns and the new bottom club takes its turn outside the league. If the founder comes last, they sit out for a season too. There is no extra team or round bye: a 20-club league plays 38 rounds and an 18-club league plays 34. A new career without a previous archive uses an opening table generated by the game. Late-opening leagues in a founding career start earlier so the full schedule fits before the July archive.

If the founder fails the final squad check, nobody is displaced. The founder keeps the club and can recruit and arrange year-round friendlies with a goalkeeper and ten outfield players. A founder who stays up renews automatically if the squad meets the next deadline. Fixtures already committed under the older regional or extra-team formats stay intact. Rotation is a gameplay rule for founder careers, not a representation of a complete lower-league pyramid.
