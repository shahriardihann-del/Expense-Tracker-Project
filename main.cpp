#include "httplib.h"
#include "json.hpp"
#include <iostream>
#include <fstream>

using namespace std;
using json = nlohmann::json;

const string DB_FILE = "expenses.json";

json readExpenses()
{
    ifstream file(DB_FILE);
    if (!file.is_open())
        return json::array();
    json j;
    try
    {
        file >> j;
    }
    catch (...)
    {
        return json::array();
    }
    return j;
}

void saveExpenses(const json &data)
{
    ofstream file(DB_FILE);
    file << data.dump(4);
}

int main()
{
    httplib::Server svr;

    svr.Options("/(.*)", [](const httplib::Request &req, httplib::Response &res)
                {
        res.set_header("Access-Control-Allow-Origin", "*");
        res.set_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
        res.set_header("Access-Control-Allow-Headers", "Content-Type"); });

    //   GET Route with Category Filtering Logic
    svr.Get("/api/expenses", [](const httplib::Request &req, httplib::Response &res)
            {
        res.set_header("Access-Control-Allow-Origin", "*");
        
        json allExpenses = readExpenses();
        
        // Check if the user passed a specific "category" parameter in the request
        if (req.has_param("category")) {
            string filterCategory = req.get_param_value("category");
            
            if (filterCategory != "All") {
                json filteredExpenses = json::array(); // Initialize an empty JSON array for filtered data
                
                // Iterate through the database and extract expenses matching the requested category
                for (const auto& expense : allExpenses) {
                    if (expense["category"] == filterCategory) {
                        filteredExpenses.push_back(expense);
                    }
                }
                // Return only the filtered expenses to the frontend
                res.set_content(filteredExpenses.dump(), "application/json");
                return;
            }
        }
        
        // If no filter is applied or "All" is requested, return the entire database
        res.set_content(allExpenses.dump(), "application/json"); });

    svr.Post("/api/add-expense", [](const httplib::Request &req, httplib::Response &res)
             {
        res.set_header("Access-Control-Allow-Origin", "*");
        try {
            json newExpense = json::parse(req.body);
            json allExpenses = readExpenses();
            allExpenses.push_back(newExpense);
            saveExpenses(allExpenses);
            cout << "✅ SUCCESS: Saved [" << newExpense["name"] << "] to database!" << endl;
            res.set_content(R"({"status": "success"})", "application/json");
        } catch (...) {
            res.status = 400;
            res.set_content(R"({"status": "error"})", "application/json");
        } });

    cout << "Starting Server..." << endl;
    cout << "C++ Backend is running at http://127.0.0.1:8081" << endl;

    svr.listen("127.0.0.1", 8081);
    return 0;
}