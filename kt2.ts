// типы
type Currency = "RUB";

type Money = {
    amount: number;
    currency: Currency;
};

type InvoiceStatus = "draft" | "issued" | "paid" | "void";


// интерфейс
interface Billable {
    title: string;
    total(): Money;
}


// базовый класс
abstract class InvoiceLine implements Billable {
    public readonly title: string;

    protected constructor(
        title: string,
        protected readonly qty: number
    ) {
        this.title = title;
    }

    protected abstract unitPrice(): Money;

    public total(): Money {
        const price = this.unitPrice();

        return {
            amount: price.amount * this.qty,
            currency: price.currency
        };
    }
}


// работа
class LaborLine extends InvoiceLine {
    constructor(
        title: string,
        qtyHours: number,
        private readonly rubPerHour: number
    ) {
        super(title, qtyHours);
    }

    protected unitPrice(): Money {
        return {
            amount: this.rubPerHour,
            currency: "RUB"
        };
    }
}


// счет
class Invoice {
    private status: InvoiceStatus = "draft";

    constructor(
        public readonly id: string,
        private readonly lines: Billable[],
        public customerType: "individual" | "company"
    ) {}

    public issue(): void {
        if (this.status !== "draft") {
            throw new Error("Invoice already issued");
        }

        this.status = "issued";
    }

    public markPaid(): void {
        if (this.status !== "issued") {
            throw new Error("Invoice is not issued");
        }

        this.status = "paid";
    }

    public getStatus(): InvoiceStatus {
        return this.status;
    }

    public getLines(): readonly Billable[] {
        return this.lines;
    }

    public getCustomerType(): "individual" | "company" {
        return this.customerType;
    }
}


// калькулятор
class InvoiceCalc {
    public sum(lines: readonly Billable[]): Money {
        return lines.reduce(
            (acc, line) => ({
                amount: acc.amount + line.total().amount,
                currency: "RUB"
            }),
            {
                amount: 0,
                currency: "RUB"
            }
        );
    }
}


// результат оплаты
type PaymentResult =
    | { ok: true; paidAt: string; method: string }
    | { ok: false; reason: "declined" | "network_error"; method: string };


// способ оплаты
interface PaymentMethod {
    methodName: string;
    pay(invoice: Invoice, amount: Money): PaymentResult;
}


// наличные
class CashPayment implements PaymentMethod {
    public readonly methodName = "cash";

    pay(invoice: Invoice, amount: Money): PaymentResult {
        if (invoice.getStatus() !== "issued") {
            return {
                ok: false,
                reason: "declined",
                method: this.methodName
            };
        }

        return {
            ok: true,
            paidAt: new Date().toISOString(),
            method: this.methodName
        };
    }
}


// перевод
class BankTransferPayment implements PaymentMethod {
    public readonly methodName = "bank_transfer";

    pay(invoice: Invoice, amount: Money): PaymentResult {

        if (invoice.getCustomerType() !== "company") {
            return {
                ok: false,
                reason: "declined",
                method: this.methodName
            };
        }

        if (invoice.getStatus() !== "issued") {
            return {
                ok: false,
                reason: "declined",
                method: this.methodName
            };
        }

        return {
            ok: true,
            paidAt: new Date().toISOString(),
            method: this.methodName
        };
    }
}


// демонстрация
async function demo() {

    const lines = [
        new LaborLine("Диагностика", 2, 1500),
        new LaborLine("Монтаж", 12, 4000),
        new LaborLine("Выравнивание", 5, 3500),
        new LaborLine("Подготовка", 1, 1000)
    ];

    const invoice = new Invoice(
        "INV-2026-0001",
        lines,
        "company"
    );

    invoice.issue();

    const calc = new InvoiceCalc();

    const total = calc.sum(invoice.getLines());

    console.log(`Общая сумма: ${total.amount} ${total.currency}`);

    const payment = new BankTransferPayment();

    const result = payment.pay(invoice, total);

    console.log("Результат оплаты:", result);

    return invoice;
}


demo().then((invoice) => {
    console.log("Создан счет:", invoice);
});
