# Leonisa Store - Legacy PHP Replication

This project is a replication of the Leonisa Store React system using a legacy PHP/MySQL/XAMPP setup.

## Features
- **Dashboard (Insights)**: Overview of store performance (Today's Sales, Monthly Sales, etc.).
- **Log Book**: Manual transaction entry with real-time total calculation.
- **Cash Desk**: Daily cash logging with denomination support and variance analysis.
- **Inventory**: Product CRUD with active/inactive status.
- **Sales Log**: Historical record of all transactions.
- **Authentication**: Secure login system with Admin and Cashier roles.
- **Premium Design**: Modern, responsive UI with light/dark aesthetics.

## Local Setup Instructions (XAMPP)

### 1. Project Placement
Copy the `Leonisa_Store_PHP` folder to your XAMPP's `htdocs` directory:
`C:\xampp\htdocs\Leonisa_Store_PHP`

### 2. Database Setup
1. Open XAMPP Control Panel and start **Apache** and **MySQL**.
2. Open your browser and go to `http://localhost/phpmyadmin`.
3. Create a new database named `leonisa`.
4. Click on the `leonisa` database, go to the **Import** tab.
5. Select the file: `migration/leonisa.sql` from the project folder.
6. Click **Go** to run the script.

### 3. Accessing the System
Open your browser and navigate to:
`http://localhost/Leonisa_Store_PHP`

### 4. Default Credentials
| Role | Username | Password |
|------|----------|----------|
| Admin | admin | password |
| Cashier | cashier | password |

## Project Structure
- `assets/`: CSS styles and JS assets.
- `includes/`: Core logic (config, auth, header/footer, sidebar).
- `migration/`: SQL database script.
- `index.php`: Dashboard.
- `login.php`: Login screen.
- `inventory.php`: Product management.
- `logbook.php`: Sales entry.
- `cash.php`: Cash management.
- `sales.php`: Transaction history.
