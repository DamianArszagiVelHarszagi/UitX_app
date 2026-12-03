// Gebruik: <Filters value={filters} onChange={setFilters} /> met filters = { category, when, city, coordinates, distance, price_max, free }.
// Stuur het object rechtstreeks mee naar GET /events. Lege waarden zijn "" (category "concert,expo" is een komma-lijst, free is 1 of "").
// "Mijn locatie" geeft coordinates ("lat,lng") en distance ("10km") zoals publiq ze noemt. Een stad geeft city. Nooit allebei tegelijk.
// Animaties met CSS transitions en animations van Reanimated 4 (docs.swmansion.com/react-native-reanimated).
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import * as Location from "expo-location";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { BottomPanel } from "@/components/ui";

const categories = [
	["concert", "Concert"],
	["expo", "Expo"],
	["theater", "Theater"],
	["film", "Film"],
	["nightlife", "Nightlife"],
	["festival", "Festival"],
	["markt", "Markt"],
	["workshop", "Workshop"],
];

const dates = [
	["all", "Alle datums"],
	["today", "Vandaag"],
	["tomorrow", "Morgen"],
	["weekend", "Dit weekend"],
	["month", "Deze maand"],
];

const buttons = [
	["category", "Categorie"],
	["when", "Wanneer"],
	["city", "Waar"],
	["price", "Prijs"],
];

const emptyFilters = { category: "", when: "", city: "", coordinates: "", distance: "", price_max: "", free: "" };

// Wat "Wissen" leegmaakt, per paneel.
const emptyPanel = {
	category: { category: "" },
	when: { when: "" },
	city: { city: "", coordinates: "", distance: "" },
	price: { price_max: "", free: "" },
};

export default function Filters({ value, onChange }) {
	// browse geeft niet altijd elke sleutel mee: vul de ontbrekende aan met ""
	const current = { ...emptyFilters, ...value };
	const [visible, setVisible] = useState(false);
	// Blijft staan na sluiten, zodat het paneel niet leeg wegschuift.
	const [panel, setPanel] = useState("category");
	const [draft, setDraft] = useState(current);
	const [price, setPrice] = useState(0);
	const [locating, setLocating] = useState(false);

	const isFree = Number(draft.free) === 1;
	const active = {
		category: Boolean(current.category),
		when: Boolean(current.when) && current.when !== "all",
		city: Boolean(current.city || current.coordinates),
		price: Boolean(current.price_max) || Number(current.free) === 1,
	};

	function openPanel(name) {
		setDraft(current);
		setPrice(Math.min(Number(current.price_max) || 0, 50));
		setPanel(name);
		setVisible(true);
	}

	function apply() {
		const free = isFree ? 1 : "";
		// 0 en 50+ betekenen: geen maximumprijs. Alleen gratis heeft ook geen maximumprijs nodig.
		const price_max = !free && price > 0 && price < 50 ? price : "";
		onChange({ ...draft, city: (draft.city || "").trim(), price_max, free });
		setVisible(false);
	}

	// Wissen geldt meteen: ook als je daarna sluit zonder "Toepassen" is de filter weg.
	function clear() {
		const cleared = { ...current, ...emptyPanel[panel] };
		setDraft(cleared);
		if (panel === "price") {
			setPrice(0);
		}
		onChange(cleared);
	}

	function toggleCategory(key) {
		const list = draft.category ? draft.category.split(",") : [];
		const next = list.includes(key) ? list.filter((item) => item !== key) : [...list, key];
		setDraft({ ...draft, category: next.join(",") });
	}

	function changePrice(next) {
		setPrice(Math.round(next));
		if (next > 0 && isFree) {
			setDraft({ ...draft, free: "" });
		}
	}

	function toggleFree() {
		setDraft({ ...draft, free: isFree ? "" : 1 });
		if (!isFree) {
			setPrice(0);
		}
	}

	async function findMyLocation() {
		setLocating(true);
		try {
			const { status } = await Location.requestForegroundPermissionsAsync();
			if (status !== "granted") {
				Alert.alert("Geen locatie", "Geef UitX toegang tot je locatie om events in de buurt te zien.");
				return;
			}
			const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
			const coordinates = `${coords.latitude.toFixed(6)},${coords.longitude.toFixed(6)}`;
			setDraft((old) => ({ ...old, city: "", coordinates, distance: "10km" }));
		} catch {
			Alert.alert("Geen locatie", "We konden je locatie niet vinden. Staat locatie aan op je gsm?");
		} finally {
			setLocating(false);
		}
	}

	const titles = { category: "Categorie", when: "Wanneer", city: "Waar", price: "Prijs" };
	const chosenCategories = (draft.category || "").split(",");
	const chosenDate = draft.when || "all";

	return (
		<>
			<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
				{buttons.map(([name, label]) => (
					<Pressable
						key={name}
						onPress={() => openPanel(name)}
						style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
					>
						<Text style={styles.pillText}>{label}</Text>
						<Ionicons name="chevron-down" size={16} color="#1A1A1A" />
						<Animated.View style={[styles.dot, active[name] && styles.dotOn]} />
					</Pressable>
				))}
			</ScrollView>

			<BottomPanel
				visible={visible}
				title={titles[panel]}
				onClose={() => setVisible(false)}
				clearLabel="Wissen"
				onClear={clear}
				applyLabel="Toepassen"
				onApply={apply}
			>
				{panel === "category" && (
					<View>
						{categories.map(([key, label]) => {
							const checked = chosenCategories.includes(key);
							return (
								<Pressable
									key={key}
									onPress={() => toggleCategory(key)}
									style={[styles.option, styles.categoryOption]}
									accessibilityRole="checkbox"
									accessibilityState={{ checked }}
								>
									<Text style={styles.optionText}>{label}</Text>
									<Animated.View style={[styles.box, checked && styles.boxOn]}>
										<Animated.View style={[styles.mark, checked && styles.markOn]}>
											<Ionicons name="checkmark" size={18} color="#FFFFFF" />
										</Animated.View>
									</Animated.View>
								</Pressable>
							);
						})}
					</View>
				)}

				{panel === "when" && (
					<View>
						{dates.map(([key, label]) => {
							const chosen = chosenDate === key;
							return (
								<Pressable
									key={key}
									onPress={() => setDraft({ ...draft, when: key })}
									style={[styles.option, styles.dateOption]}
									accessibilityRole="radio"
									accessibilityState={{ checked: chosen }}
								>
									<Animated.Text style={[styles.optionText, styles.dateText, chosen && styles.chosen]}>{label}</Animated.Text>
									<Animated.View style={[styles.radio, chosen && styles.radioOn]}>
										<Animated.View style={[styles.radioDot, chosen && styles.radioDotOn]} />
									</Animated.View>
								</Pressable>
							);
						})}
					</View>
				)}

				{panel === "city" && (
					<View style={styles.block}>
						<Text style={styles.optionText}>Locatie</Text>
						<View style={styles.search}>
							<Ionicons name="search" size={18} color="#1EFF00" />
							<TextInput
								value={draft.city || ""}
								onChangeText={(text) => setDraft({ ...draft, city: text, coordinates: "", distance: "" })}
								placeholder="Zoek een stad"
								placeholderTextColor="#8E8E93"
								returnKeyType="search"
								onSubmitEditing={apply}
								style={styles.input}
							/>
						</View>
						<Pressable
							onPress={findMyLocation}
							disabled={locating}
							style={({ pressed }) => [styles.locationButton, (pressed || locating) && styles.pressed]}
						>
							<Ionicons name="location" size={16} color="#FFFFFF" />
							<Text style={styles.locationText}>{locating ? "Zoeken..." : "Mijn locatie"}</Text>
						</Pressable>
						{draft.coordinates ? <Animated.Text style={styles.nearby}>Binnen 10 km van jouw locatie</Animated.Text> : null}
					</View>
				)}

				{panel === "price" && (
					<View>
						<Text style={styles.optionText}>Maximaal per persoon</Text>
						<Text style={styles.amount}>{price >= 50 ? "€ 50+" : `€ ${price}`}</Text>
						<Slider
							minimumValue={0}
							maximumValue={50}
							step={1}
							value={price}
							onValueChange={changePrice}
							minimumTrackTintColor="#1EFF00"
							maximumTrackTintColor="#2A2A30"
							thumbTintColor="#FFFFFF"
							style={styles.slider}
						/>
						<View style={styles.limits}>
							<Text style={styles.optionText}>€ 0</Text>
							<Text style={styles.optionText}>€ 50+</Text>
						</View>
						<Pressable
							onPress={toggleFree}
							style={styles.freeRow}
							accessibilityRole="switch"
							accessibilityState={{ checked: isFree }}
						>
							<Text style={styles.optionText}>Alleen gratis</Text>
							<Animated.View style={[styles.track, isFree && styles.trackOn]}>
								<Animated.View style={[styles.thumb, isFree && styles.thumbOn]} />
							</Animated.View>
						</Pressable>
					</View>
				)}
			</BottomPanel>
		</>
	);
}

// Zachte overgang voor elke staat die wisselt (vinkje, rondje, schakelaar, bolletje).
const soft = { transitionDuration: 200, transitionTimingFunction: "ease-out" };

const styles = StyleSheet.create({
	row: { gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
	pill: {
		flexDirection: "row",
		alignItems: "center",
		gap: 4,
		height: 38,
		paddingLeft: 14,
		paddingRight: 10,
		borderRadius: 19,
		backgroundColor: "#1EFF00",
	},
	pressed: { opacity: 0.7 },
	pillText: { fontFamily: "Poppins-Bold", fontSize: 15, color: "#1A1A1A" },
	// Bolletje rechtsboven: er is een filter actief op deze knop.
	dot: {
		position: "absolute",
		top: -3,
		right: -2,
		width: 14,
		height: 14,
		borderRadius: 7,
		borderWidth: 2,
		borderColor: "#40404A",
		backgroundColor: "#340C7F",
		opacity: 0,
		transform: [{ scale: 0.4 }],
		transitionProperty: ["opacity", "transform"],
		...soft,
	},
	dotOn: { opacity: 1, transform: [{ scale: 1 }] },

	option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
	categoryOption: { paddingVertical: 4 },
	dateOption: { paddingVertical: 6 },
	optionText: { fontFamily: "Poppins-Regular", fontSize: 16, color: "#FFFFFF" },
	dateText: { transitionProperty: "color", ...soft },
	chosen: { fontFamily: "Poppins-Bold", color: "#1EFF00" },

	box: {
		width: 24,
		height: 24,
		borderRadius: 5,
		borderWidth: 1,
		borderColor: "#FFFFFF",
		alignItems: "center",
		justifyContent: "center",
		transitionProperty: ["backgroundColor", "borderColor"],
		...soft,
	},
	boxOn: { backgroundColor: "#1EFF00", borderColor: "#1EFF00" },
	mark: { opacity: 0, transform: [{ scale: 0.5 }], transitionProperty: ["opacity", "transform"], ...soft },
	markOn: { opacity: 1, transform: [{ scale: 1 }] },

	radio: {
		width: 24,
		height: 24,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: "#FFFFFF",
		alignItems: "center",
		justifyContent: "center",
		transitionProperty: "borderColor",
		...soft,
	},
	radioOn: { borderColor: "#1EFF00" },
	radioDot: {
		width: 18,
		height: 18,
		borderRadius: 9,
		backgroundColor: "#1EFF00",
		opacity: 0,
		transform: [{ scale: 0 }],
		transitionProperty: ["opacity", "transform"],
		...soft,
	},
	radioDotOn: { opacity: 1, transform: [{ scale: 1 }] },

	block: { gap: 10 },
	search: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 40,
		paddingHorizontal: 14,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
	},
	input: { flex: 1, height: 40, padding: 0, fontFamily: "Poppins-Regular", fontSize: 14, color: "#1A1A1A" },
	locationButton: {
		alignSelf: "flex-start",
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		height: 36,
		paddingHorizontal: 12,
		borderRadius: 12,
		backgroundColor: "#1EFF00",
	},
	locationText: { fontFamily: "Reservation-Wide", fontSize: 14, color: "#FFFFFF" },
	nearby: {
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#1EFF00",
		animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
		animationDuration: 250,
	},

	amount: { fontFamily: "Poppins-Bold", fontSize: 52, color: "#FFFFFF", marginTop: 4 },
	slider: { height: 40, marginTop: 8 },
	limits: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, marginBottom: 12 },
	freeRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingVertical: 12,
		borderTopWidth: 1,
		borderBottomWidth: 1,
		borderColor: "rgba(255, 255, 255, 0.5)",
	},
	track: {
		width: 72,
		height: 36,
		borderRadius: 18,
		backgroundColor: "#2A2A30",
		transitionProperty: "backgroundColor",
		...soft,
	},
	trackOn: { backgroundColor: "#1EFF00" },
	thumb: {
		width: 36,
		height: 36,
		borderRadius: 18,
		borderWidth: 3,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
		transitionProperty: "transform",
		...soft,
		transform: [{ translateX: 0 }],
	},
	thumbOn: { transform: [{ translateX: 36 }] },
});
