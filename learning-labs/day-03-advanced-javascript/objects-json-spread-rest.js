// Topic 9: Objects, JSON, Spread Operator and Rest Operator

export function runObjectsJsonDemo() {
  console.log("=== Topic 9: Objects, JSON, Spread & Rest ===");

  const baseProduct = {
    id: "p101",
    name: "Wireless Mouse",
    pricePaise: 100000,
    vendor: "Vendor A",
  };

  // JSON.stringify -> JS Object to JSON text
  const jsonPayload = JSON.stringify(baseProduct);
  console.log("JSON String:", jsonPayload);

  // JSON.parse -> JSON text back to JS Object
  const parsedProduct = JSON.parse(jsonPayload);
  console.log("Parsed Object name:", parsedProduct.name);

  // Spread Operator (...) -> immutable copy with updated property
  const discountedProduct = { ...parsedProduct, discountApplied: true, pricePaise: 90000 };
  console.log("Spread copy:", discountedProduct);

  // Rest Operator (...) -> collect remaining function arguments
  function summarizeOrder(customerName, ...orderedItems) {
    console.log(`Customer ${customerName} ordered:`, orderedItems);
  }
  summarizeOrder("Asha", "Laptop", "Mouse", "Keyboard");
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  runObjectsJsonDemo();
}
