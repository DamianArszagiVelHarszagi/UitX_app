// Gebruik: <Filters value={filters} onChange={setFilters} /> met filters = { category, when, city, coordinates, distance, price_max, free }.
// Stuur het object rechtstreeks mee naar GET /events. Lege waarden zijn "" (category "concert,expo" is een komma-lijst, free is 1 of "").
// "Mijn locatie" geeft coordinates ("lat,lng") en distance ("10km") zoals publiq ze noemt. Een stad geeft city. Nooit allebei tegelijk.
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import * as Location from "expo-location";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { BottomPanel, Button, SwitchRow } from "@/components/ui";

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

export default function Filters({ value = emptyFilters, onChange }) {
	const [open, setOpen] = useState(null);
	const [draft, setDraft] = useState(value);
	const [price, setPrice] = useState(0);

	function openPanel(name) {
		// browse geeft niet altijd elke sleutel mee: vul de ontbrekende aan met ""
		setDraft({ ...emptyFilters, ...value });
		setPrice(Number(value.price_max) || 0);
		setOpen(name);
	}

	function apply() {
		// 0 en 50+ betekenen: geen maximumprijs
		const price_max = price > 0 && price < 50 ? price : "";
		onChange(open === "price" ? { ...draft, price_max } : draft);
		setOpen(null);
	}

	function clear() {
		if (open === "price") {
			setDraft({ ...draft, price_max: "", free: "" });
			setPrice(0);
		} else if (open === "city") {
			setDraft({ ...draft, city: "", coordinates: "", distance: "" });
		} else {
			setDraft({ ...draft, [open]: "" });
		}
	}

	function toggleCategory(key) {
		const list = draft.category ? draft.category.split(",") : [];
		const next = list.includes(key) ? list.filter((item) => item !== key) : [...list, key];
		setDraft({ ...draft, category: next.join(",") });
	}

	async function useMyLocation() {
		const { status } = await Location.requestForegroundPermissionsAsync();
		if (status !== "granted") {
			Alert.alert("Geen locatie", "Geef UitX toegang tot je locatie om events in de buurt te zien.");
			return;
		}
		try {
			const { coords } = await Location.getCurrentPositionAsync({});
			setDraft({ ...draft, city: "", coordinates: `${coords.latitude},${coords.longitude}`, distance: "10km" });
		} catch {
			Alert.alert("Geen locatie", "We konden je locatie niet vinden. Staat locatie aan op je gsm?");
		}
	}

	const titles = { category: "Categorie", when: "Wanneer", city: "Waar", price: "Prijs" };

	return (
		<>
			<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
				{buttons.map(([name, label]) => (
					<Pressable key={name} onPress={() => openPanel(name)} style={styles.pill}>
						<Text style={styles.pillText}>{label}</Text>
						<Ionicons name="chevron-down" size={16} color="#1A1A1A" />
					</Pressable>
				))}
			</ScrollView>

			<BottomPanel
				visible={open !== null}
				title={titles[open]}
				onClose={() => setOpen(null)}
				clearLabel="Wissen"
				onClear={clear}
				applyLabel="Toepassen"
				onApply={apply}
			>
				{open === "category" &&
					categories.map(([key, label]) => {
						const checked = draft.category.split(",").includes(key);
						return (
							<Pressable key={key} onPress={() => toggleCategory(key)} style={styles.option}>
								<Ionicons name={checked ? "checkbox" : "square-outline"} size={26} color="#1EFF00" />
								<Text style={styles.optionText}>{label}</Text>
							</Pressable>
						);
					})}

				{open === "when" &&
					dates.map(([key, label]) => {
						const chosen = (draft.when || "all") === key;
						return (
							<Pressable key={key} onPress={() => setDraft({ ...draft, when: key })} style={styles.option}>
								<Text style={[styles.optionText, chosen && styles.chosen]}>{label}</Text>
							</Pressable>
						);
					})}

				{open === "city" && (
					<View style={styles.block}>
						<TextInput
							value={draft.city}
							onChangeText={(text) => setDraft({ ...draft, city: text, coordinates: "", distance: "" })}
							placeholder="Zoek een stad"
							placeholderTextColor="#999999"
							style={styles.input}
						/>
						<Button label="Mijn locatie" onPress={useMyLocation} />
						{draft.coordinates !== "" && <Text style={styles.nearby}>Binnen 10 km van jouw locatie</Text>}
					</View>
				)}

				{open === "price" && (
					<View style={styles.block}>
						<Text style={styles.optionText}>Maximaal per persoon</Text>
						<Text style={styles.amount}>{price >= 50 ? "€ 50+" : `€ ${price}`}</Text>
						<Slider
							minimumValue={0}
							maximumValue={50}
							step={1}
							value={price}
							onValueChange={setPrice}
							minimumTrackTintColor="#1EFF00"
							maximumTrackTintColor="#2A2A30"
							thumbTintColor="#FFFFFF"
						/>
						<View style={styles.limits}>
							<Text style={styles.optionText}>€ 0</Text>
							<Text style={styles.optionText}>€ 50+</Text>
						</View>
						<SwitchRow
							label="Alleen gratis"
							value={draft.free === 1}
							onValueChange={(on) => setDraft({ ...draft, free: on ? 1 : "" })}
						/>
					</View>
				)}
			</BottomPanel>
		</>
	);
}

const styles = StyleSheet.create({
	row: { gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
	pill: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		height: 42,
		paddingHorizontal: 16,
		borderRadius: 21,
		backgroundColor: "#1EFF00",
	},
	pillText: { fontSize: 16, fontWeight: "700", color: "#1A1A1A" },
	option: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
	optionText: { fontSize: 16, color: "#FFFFFF" },
	chosen: { color: "#1EFF00", fontWeight: "700" },
	nearby: { fontSize: 14, color: "#1EFF00" },
	block: { gap: 12, paddingVertical: 8 },
	input: {
		height: 48,
		borderRadius: 12,
		paddingHorizontal: 16,
		fontSize: 16,
		color: "#FFFFFF",
		borderWidth: 1,
		borderColor: "#999999",
	},
	amount: { fontSize: 48, fontWeight: "700", color: "#FFFFFF" },
	limits: { flexDirection: "row", justifyContent: "space-between" },
});
