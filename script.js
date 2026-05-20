const expenseName = document.getElementById("expenseName");
const expenseAmount = document.getElementById("expenseAmount");
const expenseCategory = document.getElementById("expenseCategory");
const expenseDate = document.getElementById("expenseDate");
const addBtn = document.getElementById("addBtn");
const expenseList = document.getElementById("expenseList");

let myPieChart = null; // চার্ট সেভ রাখার ভেরিয়েবল

// ১. পেজ লোড হওয়ার সাথে সাথে C++ থেকে ডেটা আনা
const filterCategoryUI = document.getElementById("filterCategory"); // নতুন ফিল্টার সিলেক্টর

// আপডেট করা লোড ফাংশন (যেটি C++ কে ক্যাটাগরির নাম বলে দেবে)
function loadSavedExpenses(category = "All") {
  // API URL তৈরি করা (C++ কে বলা হচ্ছে কোন ক্যাটাগরি চাই)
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

// ফিল্টার চেঞ্জ হলে সাথে সাথে C++ থেকে নতুন ডেটা আনা
if (filterCategoryUI) {
  filterCategoryUI.addEventListener("change", (e) => {
    loadSavedExpenses(e.target.value);
  });
}
// ২. নতুন খরচ অ্যাড করা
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

  // UI তে ডাটা অ্যাড করা
  addExpenseToUI(expense);

  // ইনপুট ফাঁকা করা
  expenseName.value = "";
  expenseAmount.value = "";
  expenseDate.value = "";

  // C++ সার্ভারে পাঠানো
  fetch("http://127.0.0.1:8081/api/add-expense", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(expense),
  })
    .then((response) => response.json())
    .then(() => {
      // নতুন ডেটা সেভ হওয়ার পর আবার সব ডেটা টেনে এনে চার্ট আপডেট করা
      loadSavedExpenses();
    })
    .catch((error) => console.error("Error:", error));
});

// ৩. স্ক্রিনে খরচের ডিজাইন (অ্যানিমেশন সহ)
function addExpenseToUI(expense) {
  const li = document.createElement("li");
  // animate-fade-in ক্লাসটি অ্যাড করা হয়েছে
  li.className =
    "animate-fade-in flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition duration-300 transform hover:-translate-y-1";

  // ক্যাটাগরি অনুযায়ী সুন্দর ইমোজি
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

// ৪. চার্ট (গ্রাফ) তৈরি করার ম্যাজিক ফাংশন
function updateChart(data) {
  const ctx = document.getElementById("expenseChart").getContext("2d");

  // ক্যাটাগরি অনুযায়ী মোট খরচ হিসাব করা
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

  // চার্টের প্রফেশনাল কালার কোড
  const bgColors = ["#FF6B6B", "#4ECDC4", "#45B7D1", "#F7D794", "#A8E6CF"];

  if (myPieChart) {
    myPieChart.data.datasets[0].data = chartData;
    myPieChart.update(); // ডেটা বদলালে শুধু চার্ট আপডেট হবে
  } else {
    // প্রথমবার চার্ট তৈরি করা
    myPieChart = new Chart(ctx, {
      type: "doughnut", // রিং এর মতো সুন্দর চার্ট
      data: {
        labels: ["Food", "Transport", "Academic", "Bills", "Others"],
        datasets: [
          {
            data: chartData,
            backgroundColor: bgColors,
            borderWidth: 0,
            hoverOffset: 10, // হোভার করলে পপ-আপ হবে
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
