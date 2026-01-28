document.addEventListener("DOMContentLoaded", () => {

    const masterInput = document.getElementById("masterPassword");
    const serviceInput = document.getElementById("service");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const saveBtn = document.getElementById("saveBtn");
    const resetBtn = document.getElementById("resetBtn");
    const list = document.getElementById("passwordList");
    const strengthBar = document.getElementById("strengthBar");
    const genBtn = document.getElementById("genBtn");
    const exportBtn = document.getElementById("exportBtn");
    const importBtn = document.getElementById("importBtn");
    const fileInput = document.getElementById("fileInput");

    let vault = JSON.parse(localStorage.getItem("vault")) || [];
    let lastActivity = Date.now();

    render();

    saveBtn.onclick = savePassword;
    resetBtn.onclick = resetVault;
    genBtn.onclick = generatePassword;
    exportBtn.onclick = exportVault;
    importBtn.onclick = () => fileInput.click();
    fileInput.onchange = importVault;
    passwordInput.oninput = updateStrength;

    document.addEventListener("mousemove", updateActivity);
    document.addEventListener("keydown", updateActivity);
    setInterval(autoLock, 10000);

    /* ================= CORE ================= */

    async function savePassword() {
        const master = masterInput.value;
        if (!master) return alert("Master password required");

        const service = serviceInput.value.trim();
        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        if (!service || !username || !password) return;

        const encrypted = await encrypt(password, master);

        vault.push({
            id: Date.now(),
            service,
            username,
            password: encrypted
        });

        persist();
        clearInputs();
        render();
    }

    function render() {
        list.innerHTML = "";

        vault.forEach(item => {
            const li = document.createElement("li");
            li.innerHTML = `
                <strong>${item.service}</strong><br>
                ${item.username}
                <div class="actions">
                    <button class="small-btn">Reveal</button>
                    <button class="small-btn">Copy</button>
                </div>
            `;

            const [revealBtn, copyBtn] = li.querySelectorAll("button");
            revealBtn.onclick = () => revealPassword(item);
            copyBtn.onclick = () => copyPassword(item);

            list.appendChild(li);
        });
    }

    function persist() {
        localStorage.setItem("vault", JSON.stringify(vault));
    }

    function clearInputs() {
        serviceInput.value = "";
        usernameInput.value = "";
        passwordInput.value = "";
        strengthBar.style.width = "0%";
    }

    function resetVault() {
        if (!confirm("Delete entire vault?")) return;
        vault = [];
        persist();
        render();
    }

    /* ================= EXPORT / IMPORT ================= */

    function exportVault() {
        const blob = new Blob(
            [JSON.stringify({ vault })],
            { type: "application/json" }
        );

        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "password-vault.json";
        a.click();
    }

    function importVault(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            try {
                const data = JSON.parse(reader.result);
                if (!Array.isArray(data.vault)) throw new Error();
                vault = data.vault;
                persist();
                render();
                alert("Vault imported successfully");
            } catch {
                alert("Invalid vault file");
            }
        };
        reader.readAsText(file);
    }

    /* ================= SECURITY ================= */

    async function revealPassword(item) {
        const master = masterInput.value;
        if (!master) return alert("Enter master password");

        try {
            const decrypted = await decrypt(item.password, master);
            alert(`Password: ${decrypted}`);
        } catch {
            alert("Wrong master password");
        }
    }

    async function copyPassword(item) {
        const master = masterInput.value;
        if (!master) return alert("Enter master password");

        try {
            const decrypted = await decrypt(item.password, master);
            await navigator.clipboard.writeText(decrypted);
            alert("Copied (clears in 10s)");
            setTimeout(() => navigator.clipboard.writeText(""), 10000);
        } catch {
            alert("Wrong master password");
        }
    }

    /* ================= CRYPTO ================= */

    async function encrypt(text, password) {
        const enc = new TextEncoder();
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveKey(password);

        const encrypted = await crypto.subtle.encrypt(
            { name: "AES-GCM", iv },
            key,
            enc.encode(text)
        );

        return { iv: [...iv], data: [...new Uint8Array(encrypted)] };
    }

    async function decrypt(payload, password) {
        const key = await deriveKey(password);
        const decrypted = await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: new Uint8Array(payload.iv) },
            key,
            new Uint8Array(payload.data)
        );
        return new TextDecoder().decode(decrypted);
    }

    async function deriveKey(password) {
        const enc = new TextEncoder();
        const baseKey = await crypto.subtle.importKey(
            "raw",
            enc.encode(password),
            "PBKDF2",
            false,
            ["deriveKey"]
        );

        return crypto.subtle.deriveKey(
            {
                name: "PBKDF2",
                salt: enc.encode("password-keeper-salt"),
                iterations: 100000,
                hash: "SHA-256"
            },
            baseKey,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt", "decrypt"]
        );
    }

    /* ================= GENERATOR ================= */

    function generatePassword() {
        const chars =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+";
        const length = 16;
        const array = new Uint32Array(length);
        crypto.getRandomValues(array);

        let pwd = "";
        for (let i = 0; i < length; i++) {
            pwd += chars[array[i] % chars.length];
        }

        passwordInput.value = pwd;
        updateStrength();
    }

    /* ================= UX ================= */

    function updateStrength() {
        const val = passwordInput.value;
        let score = 0;
        if (val.length >= 8) score++;
        if (/[A-Z]/.test(val)) score++;
        if (/[0-9]/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        strengthBar.style.width = `${score * 25}%`;
        strengthBar.style.background =
            score < 2 ? "#ef4444" : score < 3 ? "#f59e0b" : "#22c55e";
    }

    function updateActivity() {
        lastActivity = Date.now();
    }

    function autoLock() {
        if (Date.now() - lastActivity > 60000) {
            masterInput.value = "";
        }
    }

});
