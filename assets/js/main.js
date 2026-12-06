const STORAGE_KEY = "eventParticipants";

const form = document.querySelector("#registration-form");
const nameInput = document.querySelector("#full-name");
const emailInput = document.querySelector("#email");
const ageInput = document.querySelector("#age");
const competitionInput = document.querySelector("#competition");
const searchInput = document.querySelector("#search");
const participantsList = document.querySelector("#participants-list");
const participantCount = document.querySelector("#participant-count");
const formMessage = document.querySelector("#form-message");
const listMessage = document.querySelector("#list-message");
const participants = loadParticipants();

function loadParticipants() {
	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
		return Array.isArray(saved) ? saved : [];
	} catch {
		return [];
	}
}

function saveParticipants() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(participants));
		return true;
	} catch {
		listMessage.textContent = "ذخیره‌سازی در این مرورگر در دسترس نیست.";
		return false;
	}
}

function createTextElement(tagName, className, text) {
	const element = document.createElement(tagName);
	element.className = className;
	element.textContent = text;
	return element;
}

function renderParticipants() {
	const query = searchInput.value.trim().toLocaleLowerCase("fa");
	const visibleParticipants = participants.filter((person) =>
		[person.fullName, person.email, person.competition]
			.some((value) => value.toLocaleLowerCase("fa").includes(query))
	);

	participantCount.textContent = new Intl.NumberFormat("fa-IR").format(participants.length);
	participantsList.replaceChildren();

	if (visibleParticipants.length === 0) {
		const emptyState = document.createElement("div");
		emptyState.className = "empty-state";
		const symbol = createTextElement("span", "empty-symbol", query ? "⌕" : "+");
		symbol.setAttribute("aria-hidden", "true");
		emptyState.append(symbol);
		emptyState.append(createTextElement("strong", "", query ? "نتیجه‌ای پیدا نشد" : "هنوز کسی ثبت‌نام نکرده است"));
		emptyState.append(createTextElement("span", "", query ? "عبارت دیگری را جست‌وجو کن." : "اولین نفر باش و ثبت‌نامت را انجام بده."));
		participantsList.append(emptyState);
		return;
	}

	visibleParticipants.forEach((person) => {
		const card = document.createElement("article");
		card.className = "participant-card";
		const top = document.createElement("div");
		top.className = "participant-top";
		const identity = document.createElement("div");
		identity.append(createTextElement("h3", "participant-name", person.fullName));
		identity.append(createTextElement("p", "participant-email", person.email));
		top.append(identity, createTextElement("span", "track-tag", person.competition));

		const meta = document.createElement("p");
		meta.className = "participant-meta";
		meta.append(createTextElement("span", "", `سن: ${new Intl.NumberFormat("fa-IR").format(person.age)} سال`));
		meta.append(createTextElement("span", "", `کد: ${person.id.slice(0, 6)}`));

		const actions = document.createElement("div");
		actions.className = "participant-actions";
		const exportButton = createTextElement("button", "action-button action-export", "دریافت JSON");
		exportButton.type = "button";
		exportButton.dataset.action = "export";
		exportButton.dataset.id = person.id;
		exportButton.setAttribute("aria-label", `دریافت JSON اطلاعات ${person.fullName}`);
		const deleteButton = createTextElement("button", "action-button action-delete", "حذف شرکت‌کننده");
		deleteButton.type = "button";
		deleteButton.dataset.action = "delete";
		deleteButton.dataset.id = person.id;
		actions.append(exportButton, deleteButton);

		card.append(top, meta, actions);
		participantsList.append(card);
	});
}

function downloadJson(data, filename) {
	const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	link.click();
	URL.revokeObjectURL(url);
}

function showFormMessage(message, isError = false) {
	formMessage.textContent = message;
	formMessage.classList.toggle("error", isError);
}

ageInput.addEventListener("input", () => {
	ageInput.setCustomValidity(ageInput.value && Number(ageInput.value) < 18 ? "سن شرکت‌کننده باید حداقل ۱۸ سال باشد." : "");
});

form.addEventListener("submit", (event) => {
	event.preventDefault();
	showFormMessage("");
	if (Number(ageInput.value) < 18) {
		ageInput.setCustomValidity("سن شرکت‌کننده باید حداقل ۱۸ سال باشد.");
		ageInput.reportValidity();
		showFormMessage("ثبت‌نام برای افراد زیر ۱۸ سال امکان‌پذیر نیست.", true);
		return;
	}
	ageInput.setCustomValidity("");
	if (!form.reportValidity()) return;

	const person = {
		id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
		fullName: nameInput.value.trim(),
		email: emailInput.value.trim(),
		age: Number(ageInput.value),
		competition: competitionInput.value,
		registeredAt: new Date().toISOString()
	};
	participants.unshift(person);
	if (!saveParticipants()) {
		participants.shift();
		return;
	}
	form.reset();
	renderParticipants();
	showFormMessage("ثبت‌نام با موفقیت انجام شد.");
});

searchInput.addEventListener("input", renderParticipants);

participantsList.addEventListener("click", (event) => {
	const button = event.target.closest("button[data-action]");
	if (!button) return;
	const person = participants.find((item) => item.id === button.dataset.id);
	if (!person) return;
	if (button.dataset.action === "export") {
		downloadJson(person, `participant-${person.id}.json`);
		listMessage.textContent = "فایل JSON شرکت‌کننده آماده شد.";
		return;
	}
	if (button.dataset.action === "delete") {
		const index = participants.indexOf(person);
		participants.splice(index, 1);
		if (!saveParticipants()) {
			participants.splice(index, 0, person);
			return;
		}
		listMessage.textContent = "شرکت‌کننده حذف شد.";
		renderParticipants();
	}
});

document.querySelector("#export-all").addEventListener("click", () => {
	if (participants.length === 0) {
		listMessage.textContent = "فهرست شرکت‌کنندگان خالی است.";
		return;
	}
	downloadJson(participants, "event-participants.json");
	listMessage.textContent = "فایل JSON همه شرکت‌کنندگان آماده شد.";
});

document.querySelector("#current-year").textContent = new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date());
renderParticipants();
