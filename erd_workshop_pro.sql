-- ============================================================
-- ERD Workshop Pro / Ali Motor — DDL (MySQL / PostgreSQL)
-- Sumber: src/types.ts (Invoice, InvoiceItem, Customer, ServiceItem),
--         src/App.tsx, Login.tsx, CustomerList.tsx, InvoiceForm.tsx
-- Versi ternormalisasi 3NF. Atribut derived (subtotal/total,
-- totalInvoices/totalSpent) dihitung via query, bukan disimpan.
-- ============================================================

CREATE TABLE users (
    user_id     INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    role        ENUM('administrator','view-only') NOT NULL DEFAULT 'view-only',
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    phone       VARCHAR(20),
    email       VARCHAR(100) UNIQUE
);

CREATE TABLE kendaraans (
    kendaraan_id INT AUTO_INCREMENT PRIMARY KEY,
    plate        VARCHAR(10) NOT NULL UNIQUE,   -- vehiclePlate
    model        VARCHAR(100),                  -- vehicleModel
    customer_id  INT NOT NULL,
    CONSTRAINT fk_kendaraan_customer
        FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE services (
    service_id INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    price      DECIMAL(12,2) NOT NULL DEFAULT 0,
    category   ENUM('Jasa','Suku Cadang') NOT NULL
);

CREATE TABLE invoices (
    invoice_id     VARCHAR(20) PRIMARY KEY,     -- id
    customer_id    INT NOT NULL,
    kendaraan_id   INT NOT NULL,
    user_id        INT NOT NULL,
    date           DATE NOT NULL,
    vehicle_km     INT NOT NULL DEFAULT 0,      -- vehicleKM
    status         ENUM('Lunas','Belum Bayar','Terlambat') NOT NULL DEFAULT 'Belum Bayar',
    payment_method ENUM('Tunai','Transfer','QRIS','Kartu') NOT NULL DEFAULT 'Tunai',
    discount       DECIMAL(12,2) NOT NULL DEFAULT 0,
    notes          TEXT,
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_invoice_customer
        FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_invoice_kendaraan
        FOREIGN KEY (kendaraan_id) REFERENCES kendaraans(kendaraan_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_invoice_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE detail_invoices (
    detail_id  INT AUTO_INCREMENT PRIMARY KEY,
    invoice_id VARCHAR(20) NOT NULL,
    service_id INT NULL,                        -- NULL bila item custom (description bebas)
    description VARCHAR(255) NOT NULL,
    quantity   INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
    CONSTRAINT fk_detail_invoice
        FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_detail_service
        FOREIGN KEY (service_id) REFERENCES services(service_id)
        ON UPDATE CASCADE ON DELETE SET NULL
);

-- Contoh query derived (pengganti totalSpent/totalInvoices di CustomerList.tsx)
-- SELECT c.customer_id, c.name,
--        COUNT(i.invoice_id) AS total_invoices,
--        COALESCE(SUM(d.quantity * d.unit_price) - SUM(i.discount), 0) AS total_spent
-- FROM customers c
-- LEFT JOIN invoices i ON i.customer_id = c.customer_id
-- LEFT JOIN detail_invoices d ON d.invoice_id = i.invoice_id
-- GROUP BY c.customer_id;
