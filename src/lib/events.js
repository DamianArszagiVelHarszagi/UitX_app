function dateOf(iso) {
	return iso ? iso.slice(0, 10).split("-").reverse().join("/") : null;
}

function timeOf(iso) {
	return iso ? iso.slice(11, 16) : null;
}

// endDate komt rauw van publiq, soms in UTC ("...T18:00:00+00:00"), dus nie gewoon knippen.
// new Date rekent om naar de tijd van de gsm (in belgie = Brussel, zelfde uur als start_date)
function localTimeOf(iso) {
	if (!iso) return null;
	const date = new Date(iso);
	return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

// 8 -> "8", 8.5 -> "8,50"
function euro(amount) {
	return Number.isInteger(amount) ? String(amount) : amount.toFixed(2).replace(".", ",");
}

// Prijsregels uit priceInfo, zonder de uitpas-regels en zonder regels zonder geldige prijs.
function priceOf(priceInfo) {
	const rules = (priceInfo ?? [])
		.filter((rule) => rule.category !== "uitpas")
		.map((rule) => ({ category: rule.category, amount: parseFloat(rule.price) }))
		.filter((rule) => rule.amount >= 0);

	if (rules.length === 0) {
		return { price: null, priceText: null, isFree: false };
	}

	const amounts = rules.map((rule) => rule.amount);
	const lowest = Math.min(...amounts);
	const highest = Math.max(...amounts);
	const price = rules.find((rule) => rule.category === "base")?.amount ?? lowest;

	let priceText = `€${euro(lowest)} - ${euro(highest)}`;
	if (price === 0) priceText = "Gratis";
	else if (lowest === highest) priceText = `€${euro(lowest)}`;

	return { price, priceText, isFree: price === 0 };
}

function labelOf(urlLabel) {
	if (!urlLabel) return null;
	if (typeof urlLabel === "string") return urlLabel;
	return urlLabel.nl ?? null;
}

// Schaalt een foto van de UiTdatabank (bv. photoUrl(url, 1080, 1920)). Andere URL's blijven zoals ze zijn.
export function photoUrl(url, width, height) {
	if (!url) return null;
	if (!/^https?:\/\/images\.uitdatabank\.be\//.test(url)) return url;
	const separator = url.includes("?") ? "&" : "?";
	return `${url}${separator}width=${width}&height=${height}&crop=auto`;
}

export function toEvent(apiEvent) {
	const payload = apiEvent.payload ?? {};
	const photos = (payload.mediaObject ?? [])
		.filter((media) => media.contentUrl)
		.map((media) => ({
			contentUrl: media.contentUrl,
			thumbnailUrl: media.thumbnailUrl ?? null,
			copyrightHolder: media.copyrightHolder ?? null,
		}));

	const startTime = timeOf(apiEvent.start_date);
	const endTime = localTimeOf(payload.endDate);
	// hele dag of meerdere dagen (expo, periodiek): publiq zet dan 00:00 tot 23:59, da is geen echt uur
	const allDay = startTime === "00:00" && (!endTime || endTime === "00:00" || endTime === "23:59");

	return {
		id: apiEvent.event_id,
		title: payload.name?.nl ?? apiEvent.title,
		photo: payload.image ?? null,
		photos,
		description: payload.description?.nl ?? null,
		category: apiEvent.category ?? null,
		date: apiEvent.start_date,
		dateText: dateOf(apiEvent.start_date),
		startTime: allDay ? null : startTime,
		endTime: allDay ? null : endTime,
		place: apiEvent.location_name,
		city: apiEvent.city,
		// De backend stuurt decimalen als tekst ("50.83830000"), de kaart wil een getal.
		latitude: apiEvent.latitude == null ? null : Number(apiEvent.latitude),
		longitude: apiEvent.longitude == null ? null : Number(apiEvent.longitude),
		...priceOf(payload.priceInfo),
		age: payload.typicalAgeRange ?? null,
		organizer: payload.organizer?.name?.nl ?? null,
		ticketUrl: payload.bookingInfo?.url ?? null,
		ticketLabel: labelOf(payload.bookingInfo?.urlLabel),
		friendsGoing: apiEvent.friends_going ?? [],
		// is_saved en is_going apart en nie my_status: bewaard EN going geeft my_status "going" en dan stond het hartje leeg
		isSaved: apiEvent.is_saved ?? false,
		isGoing: apiEvent.is_going ?? false,
	};
}
