import MapPin from "@/components/mappin";
import { navHeight } from "@/components/nav";
import SmallHeader from "@/components/smallheader";
import { Avatar, Button } from "@/components/ui";
import { api } from "@/lib/api";
import { photoUrl, toEvent } from "@/lib/events";
import { getDefaultCity, getUseMyLocation, setUseMyLocationPref } from "@/lib/location-pref";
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
const maxPages = 20;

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

function hasPlace(event) {
	return Number.isFinite(event.latitude) && Number.isFinite(event.longitude);
}

export default function MapScreen() {
	const router = useRouter();
	const mapRef = useRef(null);
	const insets = useSafeAreaInsets();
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
		if (city === undefined) return;
		let stopped = false;
		const place = city ? `&coordinates=${city.latitude},${city.longitude}&distance=${city.distance}` : "";

		async function loadEvents() {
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
	const navSpace = Math.max(navHeight, insets.bottom + 61);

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
								<MapPin friend={friend || friendEventIds.includes(event.id)} selected={selected === event.id} />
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

				<View style={[styles.bottom, { bottom: navSpace + 16 }]}>
					{selectedEvent && (
						<Animated.View entering={FadeInDown.duration(250)} exiting={FadeOutDown.duration(200)}>
							<Pressable style={styles.card} onPress={() => pickEvent(selectedEvent)}>
								<View style={styles.cardTop}>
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
										hitSlop={16}
										style={styles.close}
										accessibilityRole="button"
										accessibilityLabel="Sluiten"
									>
										<Image source={require("@/assets/icons/close_green.svg")} style={styles.closeIcon} />
									</Pressable>
								</View>
								<View style={styles.cardBottom}>
									<Text style={styles.when}>{selectedEvent.dateText}</Text>
									<Text style={[styles.when, styles.grow]}>{selectedEvent.startTime}</Text>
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
						<View style={styles.friendsBox}>
							<Text style={styles.friendsTitle}>Vrienden</Text>
							{friends.length > 0 ? (
								<ScrollView
									horizontal
									showsHorizontalScrollIndicator={false}
									contentContainerStyle={styles.friends}
								>
									{friends.map((person) => (
										<Pressable key={person.id} onPress={() => pickFriend(person)}>
											{({ pressed }) => (
												<Animated.View style={[styles.pop, { transform: [{ scale: pressed ? 0.9 : 1 }] }]}>
													<Avatar
														uri={person.avatar_url}
														size={66}
														name={person.name}
														selected={friend?.id === person.id}
													/>
												</Animated.View>
											)}
										</Pressable>
									))}
								</ScrollView>
							) : (
								<View style={styles.noFriends}>
									<Text style={styles.noFriendsText}>Nog geen vrienden?</Text>
									<Pressable onPress={() => router.push("/add-friend")} hitSlop={8} accessibilityRole="link">
										<Text style={styles.addLink}>Voeg een vriend toe!</Text>
									</Pressable>
								</View>
							)}
						</View>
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
		top: 16,
		left: 16,
		right: 16,
		alignItems: "flex-start",
	},
	label: {
		backgroundColor: "#340C7F",
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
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
		borderRadius: 15,
		padding: 16,
		gap: 8,
	},
	cardTop: {
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
	},
	cardBottom: {
		flexDirection: "row",
		alignItems: "center",
		gap: 32,
	},
	photo: {
		width: 77,
		height: 80,
		borderRadius: 15,
		backgroundColor: "#40404A",
	},
	title: {
		flex: 1,
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 20,
		lineHeight: 26,
	},
	close: {
		alignSelf: "flex-start",
	},
	closeIcon: {
		width: 14,
		height: 14,
	},
	when: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide-Regular",
		fontSize: 14,
	},
	grow: {
		flex: 1,
	},
	infoButton: {
		minHeight: 0,
		paddingHorizontal: 24,
		paddingVertical: 8,
		borderRadius: 22,
	},
	friendsBox: {
		backgroundColor: "#340C7F",
		borderRadius: 15,
		paddingVertical: 16,
		gap: 16,
	},
	friendsTitle: {
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 20,
		paddingHorizontal: 16,
	},
	friends: {
		flexGrow: 1,
		justifyContent: "center",
		paddingHorizontal: 16,
		gap: 16,
	},
	pop: {
		transitionProperty: "transform",
		transitionDuration: 150,
	},
	noFriends: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		gap: 8,
		paddingHorizontal: 16,
	},
	noFriendsText: {
		color: "#FFFFFF",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
	},
	addLink: {
		color: "#1EFF00",
		fontFamily: "Reservation-Wide",
		fontSize: 14,
		textDecorationLine: "underline",
	},
});
