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
		ticketUrl: payload.bookingInfo?.url ?? null,
		friendsGoing: apiEvent.friends_going ?? [],
		myStatus: apiEvent.my_status ?? null,
	};
}
