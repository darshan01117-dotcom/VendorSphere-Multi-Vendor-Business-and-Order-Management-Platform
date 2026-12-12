// Topic 11: Promises – Three States (Pending, Fulfilled, Rejected)

export function checkStockPromise(stockAvailable) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (stockAvailable > 0) {
        resolve(`Fulfilled: ${stockAvailable} units ready for checkout.`);
      } else {
        reject(new Error("Rejected: Product is out of stock."));
      }
    }, 40);
  });
}

export async function runPromisesDemo() {
  console.log("\n=== Topic 11: Promise States ===");

  const pendingPromise = checkStockPromise(5);
  console.log("Immediate state (Pending):", pendingPromise);

  const successMsg = await pendingPromise;
  console.log("Success ->", successMsg);

  try {
    await checkStockPromise(0);
  } catch (err) {
    console.log("Failure ->", err.message);
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  await runPromisesDemo();
}
