
const DB_NAME = "card-editor-db";
const DB_VERSION = 2;
const STORE_META = "meta";

export default class JSONtoDatabaseInterface {
    static #dbPromise = null;

    #initPromise = null;
    #db = null;

    // Intended as abstract class; extend it into a subclass to use it
    constructor({ storeName, versionKey, jsonUrl }) {
        if (new.target === JSONtoDatabaseInterface) {
            throw new TypeError("JsonIndexedDbStore is abstract and cannot be instantiated directly.");
        }
        this.storeName = storeName;
        this.versionKey = versionKey;
        this.jsonUrl = jsonUrl;
    }

    // Subclasses need to implement these methods
    // 1. Defines db structure that's required
    ensureSchema(_db) {
        throw new Error("Subclasses must implement ensureSchema(db).");
    }

    // Defines how to normalize the json into records
    normalizeRecords(_payload) {
        throw new Error("Subclasses must implement normalizeRecords(payload).");
    }

    // Defines how to format rows fetched from the DB
    formatAll(_rows) {
        throw new Error("Subclasses must implement formatAll(rows).");
    }

    // SHARED LOGIC
    // Initialization: check if init is already promised; if not, start init
    async init() {
        if (this.#initPromise) return this.#initPromise;

        this.#initPromise = this.#initialize().catch((error) => {
            this.#initPromise = null;
            throw error;
        });

        return this.#initPromise;
    }

    async #initialize() {

        // Step 1: open connection with indexedDB (if not done yet)
        if (!this.#db) {
            this.#db = await this.#openDatabase();
        }

        // Fetch the version of the the last JSON that was imported
        const versionRequest = this.#db
            .transaction(STORE_META, "readonly")
            .objectStore(STORE_META)
            .get(this.versionKey);

        const storedVersion = await this.#requestToPromise(versionRequest);

        // Check if there are any values in the db
        const countRecordsRequest = this.#db
            .transaction(this.storeName, "readonly")
            .objectStore(this.storeName)
            .count();

        const numberOfRecords = await this.#requestToPromise(countRecordsRequest);

        // Fetch the JSON
        const response = await fetch(this.jsonUrl, { cache: "no-cache" });
        if (!response.ok) {
            throw new Error(`Failed to fetch ${this.jsonUrl} (${response.status})`);
        }
        const payload = await response.json();

        // Check version to know if update is required
        const remoteVersion = String(payload?.version ?? "");

        if ((storedVersion?.value ?? null) === remoteVersion && numberOfRecords > 0) {
            return;
        }

        // Perform update
        const records = this.normalizeRecords(payload);
        console.log(records);

        const updateTransaction = this.#db.transaction([this.storeName, STORE_META], "readwrite");
        const store = updateTransaction.objectStore(this.storeName);
        const meta = updateTransaction.objectStore(STORE_META);

        store.clear();
        for (const record of records) {
            store.put(record);
        }
        meta.put({ key: this.versionKey, value: remoteVersion });

        await this.#transactionToPromise(updateTransaction);
    }

    #openDatabase() {
        if (JSONtoDatabaseInterface.#dbPromise) {
            return JSONtoDatabaseInterface.#dbPromise;
        }

        JSONtoDatabaseInterface.#dbPromise = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(STORE_META)) {
                    db.createObjectStore(STORE_META, { keyPath: "key" });
                }
                this.ensureSchema(db);
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => {
                JSONtoDatabaseInterface.#dbPromise = null;
                reject(request.error);
            };
        });

        return JSONtoDatabaseInterface.#dbPromise;
    }

    async getAll() {
        await this.init();
        const request = this.#db.transaction(this.storeName, "readonly");
        const rows = await this.#requestToPromise(request.objectStore(this.storeName).getAll());
        return this.formatAll(rows);
    }

    async getById(id) {
        await this.init();
        const request = this.#db.transaction(this.storeName, "readonly");
        return this.#requestToPromise(request.objectStore(this.storeName).get(id));
    }

    // HELPER METHODS
    // Wrap an indexedDB request into a promise
    #requestToPromise(request) {
        return new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    #transactionToPromise(transaction) {
        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error || new Error("IndexedDB transaction aborted"));
        });
    }

}
