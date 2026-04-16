/**
 * Global JavaScript file for Campus Marketplace
 * Implements: Theme Toggle, FAQ, Layout interactions, Character Counters, and Modals
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Dark/Light Theme Toggle (Assignment #6)
    const themeToggleBtn = document.getElementById('themeToggle');
    const body = document.body;
    
    // Check local storage for preference, default to light
    const currentTheme = localStorage.getItem('theme') || 'light';
    if (currentTheme === 'dark') {
        body.setAttribute('data-theme', 'dark');
        updateThemeIcon('dark');
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            if (body.getAttribute('data-theme') === 'dark') {
                body.removeAttribute('data-theme');
                localStorage.setItem('theme', 'light');
                updateThemeIcon('light');
            } else {
                body.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
                updateThemeIcon('dark');
            }
        });
    }

    function updateThemeIcon(theme) {
        if (!themeToggleBtn) return;
        if (theme === 'dark') {
            themeToggleBtn.innerHTML = '☀️'; // Show sun when dark
        } else {
            themeToggleBtn.innerHTML = '🌙'; // Show moon when light
        }
    }

    // 2. Collapsible FAQ Section (Assignment #2)
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        if (question) {
            question.addEventListener('click', () => {
                // Toggle active class on this item
                const isActive = item.classList.contains('active');
                
                // Optional: Close others
                faqItems.forEach(otherItem => otherItem.classList.remove('active'));
                
                if (!isActive) {
                    item.classList.add('active');
                }
            });
        }
    });

    // 3. Live Character Counter (Assignment #3)
    const descriptionInput = document.getElementById('productDesc');
    const charCounter = document.getElementById('charCount');
    
    if (descriptionInput && charCounter) {
        const maxLength = descriptionInput.getAttribute('maxlength') || 200;
        
        // Initial setup
        charCounter.textContent = `0 / ${maxLength}`;
        
        descriptionInput.addEventListener('input', (e) => {
            const currentLength = e.target.value.length;
            charCounter.textContent = `${currentLength} / ${maxLength}`;
            
            if (currentLength >= maxLength * 0.9) {
                charCounter.classList.add('limit-reached');
            } else {
                charCounter.classList.remove('limit-reached');
            }
        });
    }

    // 4. Modal Popup Implementation (Assignment #4)
    const modalOverlay = document.getElementById('negotiationModal');
    const openModalBtns = document.querySelectorAll('.open-modal-btn');
    const closeModalBtns = document.querySelectorAll('.close-modal');

    // Open Modal
    openModalBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (modalOverlay) {
                // Optionally update modal with specific product data
                const productName = btn.getAttribute('data-product') || 'this item';
                const originalPrice = btn.getAttribute('data-price') || '0';
                
                const itemNameEl = document.getElementById('modalItemName');
                const priceIndicator = document.getElementById('modalPriceIndicator');
                
                if (itemNameEl) itemNameEl.textContent = productName;
                if (priceIndicator) priceIndicator.textContent = `Asking price: ₹${originalPrice}`;

                // Reset forms
                document.getElementById('negotiateForm').style.display = 'block';
                document.getElementById('successMessage').style.display = 'none';
                document.getElementById('contactInfo').style.display = 'none';
                document.getElementById('offerPrice').value = '';

                modalOverlay.classList.add('active');
            }
        });
    });

    // Close Modal on Close Icon clicking
    closeModalBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (modalOverlay) modalOverlay.classList.remove('active');
        });
    });

    // Close Modal on Outside Click
    if (modalOverlay) {
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) {
                modalOverlay.classList.remove('active');
            }
        });
    }

    // Handle Negotiation Submission Logic (Mock logic for showing COD contact info)
    const negotiateForm = document.getElementById('negotiateForm');
    if (negotiateForm) {
        negotiateForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const offerInput = document.getElementById('offerPrice').value;
            
            if (offerInput) {
                // Mock seller consent logic
                // For demonstration, we assume any offer above 50 is "accepted" by the mock seller
                
                negotiateForm.style.display = 'none';
                const success = document.getElementById('successMessage');
                const contact = document.getElementById('contactInfo');
                
                success.style.display = 'block';
                contact.style.display = 'block';
            }
        });
    }

    // 5. Image Grid Filtering (Assignment #5)
    const filterBtns = document.querySelectorAll('.filter-btn');
    const productCards = document.querySelectorAll('.product-card');

    if (filterBtns.length > 0 && productCards.length > 0) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active from all
                filterBtns.forEach(b => b.classList.remove('active'));
                // Add active to current
                btn.classList.add('active');

                const filterValue = btn.getAttribute('data-filter');

                productCards.forEach(card => {
                    const category = card.getAttribute('data-category');
                    
                    if (filterValue === 'all' || filterValue === category) {
                        card.style.display = 'flex';
                        // Simple animation trigger
                        card.style.animation = 'fadeIn 0.5s ease forwards';
                    } else {
                        card.style.display = 'none';
                    }
                });
            });
        });
    }
});
