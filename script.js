const expenseName = document.getElementById("expenseName");
const expenseAmount = document.getElementById("expenseAmount");
const expenseCategory = document.getElementById("expenseCategory");
const expenseDate = document.getElementById("expenseDate");
const addBtn = document.getElementById("addBtn");
const expenseList = document.getElementById("expenseList");

let myPieChart = null; // Variable to store the chart instance

// 1. Fetch data from the C++ backend on page load
const filterCategoryUI = document.getElementById("filterCategory"); // Filter dropdown selector

// Updated load function that passes the selected category to the backend
function loadSavedExpenses(category = "All") {
  // Construct the API URL based on the requested category
  const apiUrl =
    category === "All"
      ? "http://127.0.0.1:8081/api/expenses"
      : `http://127.0.0.1:8081/api/expenses?category=${category}`;

  fetch(apiUrl)
    .then((response) => response.json())
    .then((data) => {
      expenseList.innerHTML = "";

      if (data.length === 0) {
        expenseList.innerHTML =
          '<p class="text-center text-gray-400 py-4">No expenses found for this category.</p>';
      } else {
        data.forEach((expense) => addExpenseToUI(expense));
      }

      updateChart(data);
    })
    .catch((error) => console.error("Error fetching data:", error));
}

// Fetch new filtered data from the backend when the filter selection changes
if (filterCategoryUI) {
  filterCategoryUI.addEventListener("change", (e) => {
    loadSavedExpenses(e.target.value);
  });
}

// 2. Add a new expense
addBtn.addEventListener("click", () => {
  const name = expenseName.value.trim();
  const amount = parseFloat(expenseAmount.value);
  const category = expenseCategory.value;
  const date = expenseDate.value;

  if (name === "" || isNaN(amount) || amount <= 0 || date === "") {
    alert("Please fill out all fields with valid information.");
    return;
  }

  const expense = {
    id: Date.now().toString(),
    name: name,
    amount: amount,
    category: category,
    date: date,
  };

  // Add the new expense data to the UI
  addExpenseToUI(expense);

  // Clear input fields
  expenseName.value = "";
  expenseAmount.value = "";
  expenseDate.value = "";

  // Send the new expense to the C++ backend
  fetch("http://127.0.0.1:8081/api/add-expense", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(expense),
  })
    .then((response) => response.json())
    .then(() => {
      // Reload all expenses and update the chart after successfully saving
      loadSavedExpenses();
    })
    .catch((error) => console.error("Error:", error));
});

// 3. Render the expense item on the screen (with animation)
function addExpenseToUI(expense) {
  const li = document.createElement("li");
  // Added animate-fade-in class for smooth rendering
  li.className =
    "animate-fade-in flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition duration-300 transform hover:-translate-y-1";

  // Assign emojis based on expense category
  const emojis = {
    Food: "🍔",
    Transport: "🚕",
    Academic: "📚",
    Bills: "💡",
    Others: "🛍️",
  };

  li.innerHTML = `
        <div class="flex items-center gap-3">
            <div class="text-2xl bg-indigo-50 p-2 rounded-lg">${emojis[expense.category] || "💰"}</div>
            <div>
                <span class="font-bold text-gray-800 text-lg">${expense.name}</span>
                <span class="text-sm text-gray-500 block">${expense.category} • ${expense.date}</span>
            </div>
        </div>
        <span class="font-bold text-rose-500 text-lg">-$${expense.amount.toFixed(2)}</span>
    `;

  expenseList.prepend(li);
}

// 4. Function to render and update the expense chart
function updateChart(data) {
  const ctx = document.getElementById("expenseChart").getContext("2d");

  // Calculate total expenses per category
  const totals = { Food: 0, Transport: 0, Academic: 0, Bills: 0, Others: 0 };
  data.forEach((item) => {
    if (totals[item.category] !== undefined) {
      totals[item.category] += item.amount;
    } else {
      totals["Others"] += item.amount;
    }
  });

  const chartData = [
    totals.Food,
    totals.Transport,
    totals.Academic,
    totals.Bills,
    totals.Others,
  ];

  // Professional color palette for the chart
  const bgColors = ["#FF6B6B", "#4ECDC4", "#45B7D1", "#F7D794", "#A8E6CF"];

  if (myPieChart) {
    myPieChart.data.datasets[0].data = chartData;
    myPieChart.update(); // Update the existing chart if data changes
  } else {
    // Initialize and render the chart for the first time
    myPieChart = new Chart(ctx, {
      type: "doughnut", // Doughnut chart type
      data: {
        labels: ["Food", "Transport", "Academic", "Bills", "Others"],
        datasets: [
          {
            data: chartData,
            backgroundColor: bgColors,
            borderWidth: 0,
            hoverOffset: 10, // Add hover offset for an interactive effect
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: "bottom" },
        },
        animation: { animateScale: true, animateRotate: true },
      },
    });
  }
}
