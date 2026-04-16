// Inline script exclusively for handling this specific modal logic
        const modal = document.getElementById('addRequestModal');
        document.getElementById('openRequestModal').addEventListener('click', () => modal.classList.add('active'));
        document.getElementById('closeReqModal').addEventListener('click', () => modal.classList.remove('active'));