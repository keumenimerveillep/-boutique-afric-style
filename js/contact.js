
const formulaire = document.getElementById("contactForm");

formulaire.addEventListener("submit", function(event) {
    event.preventDefault();

    const nom = document.getElementById("nom").value.trim();
    const email = document.getElementById("email").value.trim();
    const message = document.getElementById("message").value.trim();
    const feedback = document.getElementById("feedback");

    if (nom === "" || email === "" || message === "") {
        feedback.textContent = "Veuillez remplir tous les champs.";
        feedback.style.color = "red";
        return;
    }

    if (message.length < 10) {
        feedback.textContent = "Votre message doit contenir au moins 10 caractères.";
        feedback.style.color = "red";
        return;
    }

    feedback.textContent = "Votre message a été validé avec succès !";
    feedback.style.color = "green";

    formulaire.reset();
});
