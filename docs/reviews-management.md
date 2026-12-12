# VendorSphere – Product Reviews & Rating Recalculation

## 1. Model, Uniqueness & Privacy
`Review` ([Review.model.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/models/Review.model.js)) enforces one review per `(customerId, productId)` pair via a unique compound index, whole-integer `rating` (`1..5`), optional `title`, required `comment` (`5..1000` chars), and `isVerifiedPurchase`. Public queries (`GET /api/v1/products/:id/reviews`) populate only `customerId.name` so private emails and phones are never exposed.

## 2. Phase 9 Verification Label
Because parent `Order` and vendor suborder purchase workflows belong to Phase 10, Phase 9 reviews set `isVerifiedPurchase: false` and display an explicit **`Unverified Purchase`** badge. Purchase-verified eligibility will activate when Phase 10 Delivered orders are connected.

## 3. Atomic Stats Recalculation & Ownership
- Duplicate creation (`POST /api/v1/reviews` for an already reviewed product) returns `409 Conflict`, guiding customers to edit their existing review (`PUT /api/v1/reviews/:id`).
- Editing (`PUT`) and deleting (`DELETE`) verify `review.customerId === req.user._id` (or `admin` on `DELETE`), returning `403 Forbidden` otherwise.
- Every create, edit, or delete invokes `recalculateProductRatingStats(productId)` using MongoDB aggregation (`$avg` and `$sum`) to update `Product.averageRating` and `Product.reviewCount` immediately.
