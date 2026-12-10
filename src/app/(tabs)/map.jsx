import MapPin from "@/components/mappin";
import { navHeight } from "@/components/nav";
import SmallHeader from "@/components/smallheader";
import { Avatar, Button } from "@/components/ui";
import { api } from "@/lib/api";
import { photoUrl, toEvent } from "@/lib/events";
import { getDefaultCity, getUseMyLocation, setUseMyLocationPref } from "@/lib/location-pref";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Location from "expo-location";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const brussels = { latitude: 50.8503, longitude: 4.3517 };
const zoom = { latitudeDelta: 0.03, longitudeDelta: 0.03 };
// De backend haalt max 200 events op (10 pagina's van 20). Dit is een veiligheid tegen een oneindige lus.
const maxPages = 20;

// Paarse kaart zoals in Figma. Werkt alleen op Google Maps (Android), Apple Maps negeert dit.
const purpleMap = [
	{ elementType: "geometry", stylers: [{ color: "#8881B1" }] },
	{ elementType: "labels.icon", stylers: [{ visibility: "off" }] },
	{ elementType: "labels.text.fill", stylers: [{ color: "#FFFFFF" }] },
	{ elementType: "labels.text.stroke", stylers: [{ color: "#61549F" }] },
	{ featureType: "poi", stylers: [{ visibility: "off" }] },
	{ featureType: "transit", stylers: [{ visibility: "off" }] },
	{ featureType: "road", elementType: "geometry", stylers: [{ color: "#61549F" }] },
	{ featureType: "water", elementType: "geometry", stylers: [{ color: "#5C4E9D" }] },
];

// Alleen echte getallen mogen naar de kaart, anders crasht react-native-maps.
function hasPlace(event) {
	return Number.isFinite(event.latitude) && Number.isFinite(event.longitude);
}

function distanceText(a, b) {
	const rad = Math.PI / 180;
	const dLat = (b.latitude - a.latitude) * rad;
	const dLon = (b.longitude - a.longitude) * rad;
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
	const km = 12742 * Math.asin(Math.sqrt(h));
	return km < 1 ? "< 1km" : `${Math.round(km)}km`;
}

// "18:00" -> "18", "18:30" -> "18u30". Het laatste uur krijgt altijd een "u".
function hourText(time, last) {
	const [hour, minutes] = time.split(":");
	if (minutes !== "00") return `${Number(hour)}u${minutes}`;
	return last ? `${Number(hour)}u` : String(Number(hour));
}

// Zoals in Figma: "18 - 19u".
function timeText(event) {
	if (!event.startTime) return null;
	if (!event.endTime || event.endTime === event.startTime) return hourText(event.startTime, true);
	return `${hourText(event.startTime, false)} - ${hourText(event.endTime, true)}`;
}

export default function MapScreen() {
	const router = useRouter();
	const mapRef = useRef(null);
	const insets = useSafeAreaInsets();
	// undefined = nog aan het lezen, null = geen standaardstad
	const [city, setCity] = useState(undefined);
	const [events, setEvents] = useState([]);
	const [friends, setFriends] = useState(null);
	const [friendEvents, setFriendEvents] = useState([]);
	const [position, setPosition] = useState(brussels);
	const [friend, setFriend] = useState(null);
	const [selected, setSelected] = useState(null);
	const [failed, setFailed] = useState(false);
	const [tries, setTries] = useState(0);

	useEffect(() => {
		// wachten tot de stad gelezen is, anders eerst brussel en dan nog eens de stad
		if (city === undefined) return;
		// bij Opnieuw of een andere stad stopt de oude lus, anders lopen er twee
		let stopped = false;
		// zonder plaats geeft de backend 10km rond brussel, dan zijn er in gent geen pins
		const place = city ? `&coordinates=${city.latitude},${city.longitude}&distance=${city.distance}` : "";

		// Pagina per pagina: de pins verschijnen al terwijl de rest nog laadt.
		async function loadEvents() {
			// Een Map op id: hetzelfde event kan op 2 pagina's staan, en een dubbele key breekt de pins.
			const all = new Map();
			let page = 1;
			let lastPage = 1;
			while (page <= lastPage && page <= maxPages) {
				const result = await api(`/events?page=${page}${place}`);
				if (stopped) return;
				for (const event of result.data.map(toEvent)) all.set(event.id, event);
				setEvents([...all.values()]);
				lastPage = result.last_page ?? 1;
				page++;
			}
		}

		loadEvents().catch(() => {
			if (!stopped) setFailed(true);
		});
		return () => {
			stopped = true;
		};
	}, [tries, city]);

	useFocusEffect(
		useCallback(() => {
			let cancelled = false;

			// vrienden elke keer als de tab focus krijgt, anders ziet een nieuwe vriend er pas na herstart
			async function loadFriends() {
				const [me, friendships, going] = await Promise.all([
					api("/me"),
					api("/friends"),
					api("/friends/events"),
				]);
				if (cancelled) return;
				setFriends(
					friendships
						.filter((item) => item.status === "accepted" && item.requester && item.addressee)
						.map((item) => (item.requester.id === me.id ? item.addressee : item.requester)),
				);
				setFriendEvents(
					going
						.filter((item) => item.user && item.event)
						.map((item) => ({ user: item.user, event: toEvent(item.event) })),
				);
			}

			async function syncLocation() {
				const enabled = await getUseMyLocation(true);
				if (!enabled) {
					if (!cancelled) setPosition(brussels);
					return;
				}

				let { status } = await Location.getForegroundPermissionsAsync();
				if (status === "undetermined") {
					const req = await Location.requestForegroundPermissionsAsync();
					status = req.status;
				}

				if (status !== "granted") {
					await setUseMyLocationPref(false);
					if (!cancelled) setPosition(brussels);
					return;
				}

				const { coords } = await Location.getCurrentPositionAsync({
					accuracy: Location.Accuracy.Balanced,
				});
				if (!cancelled) {
					setPosition({ latitude: coords.latitude, longitude: coords.longitude });
				}
			}

			// stad uit instellingen, zo opent de kaart daar
			getDefaultCity().then((place) => {
				if (!cancelled) setCity(place);
			});

			loadFriends().catch(() => {
				if (!cancelled) setFailed(true);
			});

			syncLocation().catch(() => {
				if (!cancelled) setPosition(brussels);
			});

			return () => {
				cancelled = true;
			};
			// useCallback blijft: Expo Router docs, anders draait de effect elke render
		}, []),
	);

	function eventsOf(person) {
		return friendEvents.filter((item) => item.user.id === person.id).map((item) => item.event);
	}

	const friendEventIds = friendEvents.map((item) => item.event.id);
	const eventsOfFriend = friend ? eventsOf(friend) : [];
	const shown = (friend ? eventsOfFriend : events).filter(hasPlace);
	const selectedEvent = shown.find((event) => event.id === selected);
	const located = position !== brussels;
	// zelfde hoogte als de navbar echt heeft (nav.jsx), op android met 3 knoppen is die hoger dan navHeight
	const navSpace = Math.max(navHeight, insets.bottom + 61);

	// De pin komt in het bovenste deel van de kaart, boven de event-kaart.
	function moveTo(place) {
		mapRef.current?.animateToRegion(
			{ ...zoom, latitude: place.latitude - zoom.latitudeDelta * 0.25, longitude: place.longitude },
			300,
		);
	}

	function pickEvent(event) {
		setSelected(event.id);
		moveTo(event);
	}

	function pickFriend(person) {
		const next = friend?.id === person.id ? null : person;
		setFriend(next);
		setSelected(null);
		if (!next) return;

		const places = eventsOf(next)
			.filter(hasPlace)
			.map((event) => ({ latitude: event.latitude, longitude: event.longitude }));
		if (places.length === 1) moveTo(places[0]);
		if (places.length > 1) {
			mapRef.current?.fitToCoordinates(places, {
				edgePadding: { top: 100, right: 60, bottom: navSpace + 170, left: 60 },
				animated: true,
			});
		}
	}

	function retry() {
		setFailed(false);
		setTries(tries + 1);
	}

	return (
		<View style={styles.screen}>
			<SmallHeader title="Kaart" />
			<View style={styles.mapBox}>
				{/* initialRegion leest de kaart maar 1 keer: wachten op de stad, en de key maakt de kaart opnieuw als je een andere stad kiest */}
				{city !== undefined && (
					<MapView
						key={city?.name ?? "brussel"}
						ref={mapRef}
						style={styles.map}
						userInterfaceStyle="dark"
						customMapStyle={purpleMap}
						initialRegion={
							city
								? { latitude: city.latitude, longitude: city.longitude, latitudeDelta: city.delta, longitudeDelta: city.delta }
								: { ...brussels, ...zoom }
						}
						showsUserLocation={located}
						moveOnMarkerPress={false}
						toolbarEnabled={false}
					>
						{shown.map((event) => (
							<Marker
								key={event.id}
								coordinate={{ latitude: event.latitude, longitude: event.longitude }}
								centerOffset={{ x: 0, y: -22 }}
								zIndex={selected === event.id ? 1 : 0}
								onPress={() => pickEvent(event)}
							>
								<MapPin friend={friend || friendEventIds.includes(event.id)} grey={selected === event.id} />
							</Marker>
						))}
					</MapView>
				)}

				{friend && (
					<Animated.View
						key={friend.id}
						entering={FadeIn.duration(250)}
						exiting={FadeOut.duration(150)}
						style={styles.top}
					>
						<Text style={styles.label}>
							{friend.name} gaat naar <Text style={styles.green}>{eventsOfFriend.length}</Text>{" "}
							{eventsOfFriend.length === 1 ? "event" : "events"}
						</Text>
					</Animated.View>
				)}

				{failed && !friend && (
					<Animated.View entering={FadeIn.duration(250)} style={styles.top}>
						<Pressable onPress={retry}>
							<Text style={styles.label}>
								Kan de kaart niet laden. <Text style={styles.green}>Opnieuw</Text>
							</Text>
						</Pressable>
					</Animated.View>
				)}

				<View style={[styles.bottom, { bottom: navSpace + 20 }]}>
					{selectedEvent && (
						<Animated.View entering={FadeInDown.duration(250)} exiting={FadeOutDown.duration(200)}>
							<Pressable style={styles.card} onPress={() => pickEvent(selectedEvent)}>
								<View style={styles.cardRow}>
									<Image
										source={photoUrl(selectedEvent.photo, 160, 160)}
										style={styles.photo}
										contentFit="cover"
										transition={200}
									/>
									<Text style={styles.title} numberOfLines={2}>
										{selectedEvent.title}
									</Text>
									<Pressable
										onPress={() => setSelected(null)}
										hitSlop={12}
										style={styles.close}
										accessibilityLabel="Sluiten"
									>
										<Ionicons name="close" size={22} color="#1EFF00" />
									</Pressable>
								</View>
								<View style={styles.cardRow}>
									<Text style={styles.info}>{selectedEvent.dateText?.slice(0, 5)}</Text>
									<Text style={styles.info}>{timeText(selectedEvent)}</Text>
									<Text style={[styles.info, styles.grow]}>{located ? distanceText(position, selectedEvent) : null}</Text>
									<Button
										label="Info"
										onPress={() => router.push({ pathname: "/detail", params: { id: selectedEvent.id } })}
										style={styles.infoButton}
									/>
								</View>
							</Pressable>
						</Animated.View>
					)}

					{friends && (
						<ScrollView
							horizontal
							showsHorizontalScrollIndicator={false}
							style={styles.friendsBox}
							contentContainerStyle={styles.friends}
						>
							{friends.map((person) => (
								<Pressable key={person.id} onPress={() => pickFriend(person)}>
									{({ pressed }) => (
										<Animated.View style={[styles.pop, { transform: [{ scale: pressed ? 0.9 : 1 }] }]}>
											<Avatar
												uri={person.avatar_url}
												size={52}
												name={person.name}
												selected={friend?.id === person.id}
											/>
										</Animated.View>
									)}
								</Pressable>
							))}
							{friends.length === 0 && (
								<Pressable onPress={() => router.push("/add-friend")} style={styles.noFriends}>
									<Text style={styles.info}>Nog geen vrienden.</Text>
									<Text style={[styles.info, styles.green]}>Vriend toevoegen</Text>
								</Pressable>
							)}
						</ScrollView>
					)}
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		backgroundColor: "#40404A",
	},
	mapBox: {
		flex: 1,
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
		overflow: "hidden",
		backgroundColor: "#8881B1",
	},
	map: {
		flex: 1,
	},
	top: {
		position: "absolute",
		top: 20,
		left: 16,
		right: 16,
		alignItems: "flex-start",
	},
	label: {
		backgroundColor: "#340C7F",
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 16,
		paddingVertical: 8,
		paddingHorizontal: 16,
		borderRadius: 20,
		overflow: "hidden",
	},
	green: {
		color: "#1EFF00",
	},
	bottom: {
		position: "absolute",
		left: 16,
		right: 16,
		gap: 16,
	},
	card: {
		backgroundColor: "#340C7F",
		borderRadius: 12,
		padding: 12,
		gap: 12,
	},
	cardRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
	},
	photo: {
		width: 77,
		height: 77,
		borderRadius: 12,
		backgroundColor: "#40404A",
	},
	title: {
		flex: 1,
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 16,
		lineHeight: 30,
	},
	close: {
		alignSelf: "flex-start",
	},
	info: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 16,
	},
	grow: {
		flex: 1,
	},
	infoButton: {
		height: 34,
		paddingHorizontal: 22,
	},
	friendsBox: {
		flexGrow: 0,
		backgroundColor: "#340C7F",
		borderRadius: 12,
	},
	friends: {
		paddingHorizontal: 16,
		paddingVertical: 14,
		gap: 24,
	},
	pop: {
		transitionProperty: "transform",
		transitionDuration: 150,
	},
	noFriends: {
		flexDirection: "row",
		gap: 8,
		paddingVertical: 12,
	},
});
