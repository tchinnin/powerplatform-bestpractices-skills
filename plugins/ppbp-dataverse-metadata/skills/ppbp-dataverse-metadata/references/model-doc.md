# Model documentation

A model document is the review view of the schema, for people and agents. Any location and
any format that renders Mermaid work. It describes the schema whatever its source: the dev
environment or a schema-as-code tool.

## Content

One document per domain or group of tables, with:

1. **Domain name and short description.**
2. **Mermaid ERD** — `erDiagram` syntax, with all tables, relationships and cardinality.
3. **Table specs** — one section per table: Display Name, Schema Name, Description, full
   column list, relationship list.
4. **Open questions** — unresolved design decisions; clear them as decisions are made.

## Example

````markdown
# Orders

Customer orders and their lines, from entry to delivery.

```mermaid
erDiagram
    prfx_Order ||--o{ prfx_OrderLine : "contains"
```

## Order (`prfx_Order`)

A customer's request for products, tracked until delivery.

| Display Name | Schema Name | Type | Required | Description |
|---|---|---|---|---|
| Order Number | `prfx_OrderNumber` | AutoNumber | No | Reference given to the customer |
| Status | `prfx_StatusCode` | Choice (`prfx_choice_OrderStatus`) | Yes | Progress of the order |

| Relationship | Target | On delete |
|---|---|---|
| Order lines (1:N) | `prfx_OrderLine` | Cascade: a line has no meaning without its order |

## Open questions

- Can an order be split across several deliveries?
````

## Keep it current

Update the document in the same change as the schema: reviewers read it instead of the
environment.

## Anti-patterns

| Anti-pattern | Correct approach |
|---|---|
| Changing the schema without updating the document. | Update both in the same change. |
| One flat document for all tables. | One per domain or group of tables. |
