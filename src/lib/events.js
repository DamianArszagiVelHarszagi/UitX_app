function timeOf(iso) {
	return iso ? iso.slice(11, 16) : null;
}

export function toEvent(apiEvent) {
	const payload = apiEvent.payload ?? {};
	const basePrice = payload.priceInfo?.find((p) => p.category === "base") ?? payload.priceInfo?.[0];
	const price = basePrice ? Number(basePrice.price) : null;

	return {
		id: apiEvent.event_id,
		title: payload.name?.nl ?? apiEvent.title,
		photo: payload.image ?? null,
		description: payload.description?.nl ?? null,
		category: apiEvent.category ?? null,
		date: apiEvent.start_date,
		dateText: apiEvent.start_date ? apiEvent.start_date.slice(0, 10).split("-").reverse().join("/") : null,
		startTime: timeOf(apiEvent.start_date),
		endTime: timeOf(payload.endDate),
		place: apiEvent.location_name,
		city: apiEvent.city,
		latitude: apiEvent.latitude,
		longitude: apiEvent.longitude,
		price,
		priceText: price === null ? null : price === 0 ? "Gratis" : `€${price}`,
		isFree: price === 0,
		age: payload.typicalAgeRange ?? null,
		organizer: payload.organizer?.name?.nl ?? null,
		ticketUrl: payload.bookingInfo?.url ?? null,
		friendsGoing: apiEvent.friends_going ?? [],
		myStatus: apiEvent.my_status ?? null,
	};
}
