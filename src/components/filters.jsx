// Gebruik: <Filters value={filters} onChange={setFilters} />, start met emptyFilters (hieronder, alle sleutels).
// Stuur het object rechtstreeks mee naar GET /events. Lege waarden zijn "".
// category "concert,expo" is een komma-lijst, free is 1 of "".
// "Mijn locatie" geeft coordinates ("lat,lng") en distance ("10km") zoals publiq ze noemt.
// Een stad geeft city. Nooit allebei tegelijk.
// "Heel België" geeft region "all". Zonder city, coordinates of region toont de backend alleen Brussel.
// "Kies een datum" geeft when "date" met date_from en date_to (YYYY-MM-DD). Eén dag: beide dezelfde datum.
// Animaties met CSS transitions en animations van Reanimated 4 (docs.swmansion.com/react-native-reanimated).
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import * as Location from "expo-location";
import { useRef, useState } from "react";
import {
	Alert,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
	useWindowDimensions,
} from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";
import Animated from "react-native-reanimated";
import { BottomPanel } from "@/components/ui";

// Zelfde Nederlandse kalender als de profielkalender.
LocaleConfig.locales["nl"] = {
	monthNames: [
		"Januari", "Februari", "Maart", "April", "Mei", "Juni",
		"Juli", "Augustus", "September", "Oktober", "November", "December",
	],
	monthNamesShort: [
		"Jan", "Feb", "Mrt", "Apr", "Mei", "Jun",
		"Jul", "Aug", "Sep", "Okt", "Nov", "Dec",
	],
	dayNames: [
		"Zondag", "Maandag", "Dinsdag", "Woensdag",
		"Donderdag", "Vrijdag", "Zaterdag",
	],
	dayNamesShort: ["Z", "M", "D", "W", "D", "V", "Z"],
	today: "Vandaag",
};
LocaleConfig.defaultLocale = "nl";

const categories = [
	["concert", "Concert"],
	["expo", "Expo"],
	["theater", "Theater"],
	["film", "Film"],
	["nightlife", "Nightlife"],
	["festival", "Festival"],
	["markt", "Markt"],
	["workshop", "Workshop"],
	["lezing", "Lezing"],
	["rondleiding", "Rondleiding"],
	["feest", "Feest"],
	["spel", "Spel"],
	["sport", "Sport"],
];

const dates = [
	["all", "Alle datums"],
	["today", "Vandaag"],
	["tomorrow", "Morgen"],
	["weekend", "Dit weekend"],
	["month", "Deze maand"],
	["date", "Kies een datum"],
];

const shortMonths = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

// De 4 knoppen, en de titel van hun paneel.
const panels = { category: "Categorie", when: "Wanneer", city: "Waar", price: "Prijs" };

// Geen enkele filter. browse start hiermee en "Wis alle filters" zet dit terug.
export const emptyFilters = {
	category: "",
	when: "",
	date_from: "",
	date_to: "",
	city: "",
	coordinates: "",
	distance: "",
	region: "",
	price_max: "",
	free: "",
};

// Wat "Wissen" leegmaakt, per paneel.
const emptyPanel = {
	category: { category: "" },
	when: { when: "", date_from: "", date_to: "" },
	city: { city: "", coordinates: "", distance: "", region: "" },
	price: { price_max: "", free: "" },
};

// Date naar "2026-12-20" (lokale tijd, zoals de kalender).
function toDateString(date) {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
}

// "2026-12-20" naar "20 dec".
function shortDate(date) {
	const [, month, day] = date.split("-");
	return `${Number(day)} ${shortMonths[Number(month) - 1]}`;
}

// Groene periode van from tot en met to, voor markingType="period".
function periodMarks(from, to) {
	const marks = {};
	if (!from) {
		return marks;
	}
	const end = to || from;
	const [year, month, day] = from.split("-").map(Number);
	const date = new Date(year, month - 1, day);
	let dateString = from;
	while (dateString <= end) {
		marks[dateString] = {
			color: "#1EFF00",
			customTextStyle: { color: "#FFFFFF", fontFamily: "Poppins-Bold" },
		};
		date.setDate(date.getDate() + 1);
		dateString = toDateString(date);
	}
	marks[from].startingDay = true;
	marks[end].endingDay = true;
	return marks;
}

export default function Filters({ value, onChange }) {
	const [visible, setVisible] = useState(false);
	// Blijft staan na sluiten, zodat het paneel niet leeg wegschuift.
	const [panel, setPanel] = useState("category");
	const [draft, setDraft] = useState(value);
	const [price, setPrice] = useState(0);
	const [locating, setLocating] = useState(false);
	const { height } = useWindowDimensions();
	const whenScroll = useRef(null);
	// toegepast terwijl "Zoeken..." nog bezig was: de locatie moet er achteraf nog bij
	const appliedWhileLocating = useRef(null);

	const isFree = Number(draft.free) === 1;
	const allBelgium = draft.region === "all";
	// "".split(",") geeft [""], daarom de lege lijst apart
	const chosenCategories = draft.category ? draft.category.split(",") : [];
	const today = toDateString(new Date());
	const active = {
		category: Boolean(value.category),
		when: Boolean(value.when),
		city: Boolean(value.city || value.coordinates || value.region),
		price: Boolean(value.price_max) || Number(value.free) === 1,
	};

	function openPanel(name) {
		setDraft(value);
		setPrice(Math.min(Number(value.price_max) || 0, 50));
		setPanel(name);
		setVisible(true);
	}

	function apply() {
		const free = isFree ? 1 : "";
		// 0 en 50+ betekenen: geen maximumprijs. Alleen gratis heeft ook geen maximumprijs nodig.
		const price_max = !free && price > 0 && price < 50 ? price : "";
		// "Alle datums" (of "Kies een datum" zonder datum) is geen filter, anders verdwijnen de rijen in browse
		let when = draft.when;
		if (when === "all" || (when === "date" && !draft.date_from)) when = "";
		const applied = { ...draft, when, city: draft.city.trim(), price_max, free };
		onChange(applied);
		appliedWhileLocating.current = locating ? applied : null;
		setVisible(false);
	}

	// Wissen geldt meteen: ook als je daarna sluit zonder "Toepassen" is de filter weg.
	function clear() {
		const cleared = { ...value, ...emptyPanel[panel] };
		// anders zet een late locatie de oude filters terug
		appliedWhileLocating.current = null;
		setDraft(cleared);
		if (panel === "price") {
			setPrice(0);
		}
		onChange(cleared);
	}

	function toggleCategory(key) {
		const next = chosenCategories.includes(key)
			? chosenCategories.filter((item) => item !== key)
			: [...chosenCategories, key];
		setDraft({ ...draft, category: next.join(",") });
	}

	// Een andere keuze dan "Kies een datum" wist de gekozen dagen.
	function chooseWhen(key) {
		if (key === "date") {
			setDraft({ ...draft, when: key });
		} else {
			setDraft({ ...draft, when: key, date_from: "", date_to: "" });
		}
	}

	// Eerste tik: één dag. Tik op een latere dag: einde van de periode. Anders opnieuw beginnen met die dag.
	function pickDay(day) {
		const date = day.dateString;
		const oneDay = draft.date_from && draft.date_from === draft.date_to;
		if (oneDay && date > draft.date_from) {
			setDraft({ ...draft, date_to: date });
		} else {
			setDraft({ ...draft, date_from: date, date_to: date });
		}
	}

	function toggleBelgium() {
		setDraft({
			...draft,
			region: allBelgium ? "" : "all",
			city: "",
			coordinates: "",
			distance: "",
		});
	}

	// Een stad typen wist de locatie en "Heel België".
	function changeCity(text) {
		setDraft({ ...draft, city: text, coordinates: "", distance: "", region: "" });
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
				Alert.alert(
					"Geen locatie",
					"Geef UitX toegang tot je locatie om events in de buurt te zien.",
				);
				return;
			}
			const { coords } = await Location.getCurrentPositionAsync({
				accuracy: Location.Accuracy.Balanced,
			});
			const coordinates = `${coords.latitude.toFixed(6)},${coords.longitude.toFixed(6)}`;
			const place = { city: "", coordinates, distance: "10km", region: "" };
			// (old) => moet blijven: na de await is draft al oud
			setDraft((old) => ({ ...old, ...place }));
			// al op Toepassen geduwd tijdens het zoeken: locatie alsnog meesturen
			if (appliedWhileLocating.current) {
				onChange({ ...appliedWhileLocating.current, ...place });
			}
		} catch {
			Alert.alert("Geen locatie", "We konden je locatie niet vinden. Staat locatie aan op je gsm?");
		} finally {
			appliedWhileLocating.current = null;
			setLocating(false);
		}
	}

	const chosenDate = draft.when || "all";
	let dateText = "";
	if (draft.date_from) {
		dateText = shortDate(draft.date_from);
		if (draft.date_to && draft.date_to !== draft.date_from) {
			dateText += ` - ${shortDate(draft.date_to)}`;
		}
	}

	return (
		<>
			<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
				{Object.entries(panels).map(([name, label]) => (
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
				title={panels[panel]}
				onClose={() => setVisible(false)}
				clearLabel="Wissen"
				onClear={clear}
				applyLabel="Toepassen"
				onApply={apply}
			>
				{panel === "category" && (
					// 13 categorieën: op een kleine gsm scrollen, net als Wanneer
					<ScrollView style={{ maxHeight: height - 320 }}>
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
					</ScrollView>
				)}

				{panel === "when" && (
					// Met de kalender is het paneel hoog: scrollen op een kleine gsm.
					// Komt de kalender erbij, dan scrollt hij in beeld.
					<ScrollView
						ref={whenScroll}
						style={{ maxHeight: height - 320 }}
						onContentSizeChange={() => {
							if (chosenDate === "date") whenScroll.current?.scrollToEnd();
						}}
					>
						{dates.map(([key, label]) => {
							const chosen = chosenDate === key;
							return (
								<Pressable
									key={key}
									onPress={() => chooseWhen(key)}
									style={[styles.option, styles.dateOption]}
									accessibilityRole="radio"
									accessibilityState={{ checked: chosen }}
								>
									<Animated.Text style={[styles.optionText, styles.dateText, chosen && styles.chosen]}>
										{label}
									</Animated.Text>
									{key === "date" && dateText ? (
										<Text style={styles.dateChoice} numberOfLines={1}>
											{dateText}
										</Text>
									) : null}
									<Animated.View style={[styles.radio, chosen && styles.radioOn]}>
										<Animated.View style={[styles.radioDot, chosen && styles.radioDotOn]} />
									</Animated.View>
								</Pressable>
							);
						})}
						{chosenDate === "date" && (
							<View style={styles.calendarCard}>
								<Calendar
									current={draft.date_from || today}
									minDate={today}
									firstDay={1}
									markingType="period"
									markedDates={periodMarks(draft.date_from, draft.date_to)}
									onDayPress={pickDay}
									disableAllTouchEventsForDisabledDays
									theme={{
										calendarBackground: "#2E0F78",
										monthTextColor: "#FFFFFF",
										textMonthFontFamily: "Reservation-Wide",
										textMonthFontSize: 16,
										arrowColor: "#FFFFFF",
										textSectionTitleColor: "#FFFFFF",
										textDayHeaderFontFamily: "Poppins-Regular",
										textDayHeaderFontSize: 14,
										dayTextColor: "#FFFFFF",
										textDayFontFamily: "Poppins-Regular",
										textDayFontSize: 14,
										textDisabledColor: "#7665A8",
										textInactiveColor: "#7665A8",
										todayTextColor: "#1EFF00",
									}}
								/>
							</View>
						)}
					</ScrollView>
				)}

				{panel === "city" && (
					<View style={styles.block}>
						<Text style={styles.optionText}>Locatie</Text>
						<View style={styles.search}>
							<Ionicons name="search" size={18} color="#1EFF00" />
							<TextInput
								value={draft.city}
								onChangeText={changeCity}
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
							style={({ pressed }) => [
								styles.locationButton,
								(pressed || locating) && styles.pressed,
							]}
						>
							<Ionicons name="location" size={16} color="#FFFFFF" />
							<Text style={styles.locationText}>{locating ? "Zoeken..." : "Mijn locatie"}</Text>
						</Pressable>
						{draft.coordinates ? (
							<Animated.Text style={styles.nearby}>Binnen 10 km van jouw locatie</Animated.Text>
						) : null}
						<Pressable
							onPress={toggleBelgium}
							style={styles.freeRow}
							accessibilityRole="switch"
							accessibilityState={{ checked: allBelgium }}
						>
							<Text style={styles.optionText}>Heel België</Text>
							<Animated.View style={[styles.track, allBelgium && styles.trackOn]}>
								<Animated.View style={[styles.thumb, allBelgium && styles.thumbOn]} />
							</Animated.View>
						</Pressable>
						<Text style={styles.hint}>Zonder keuze zie je events in Brussel.</Text>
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
	dateChoice: {
		flex: 1,
		marginHorizontal: 12,
		textAlign: "right",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#1EFF00",
	},
	calendarCard: {
		marginTop: 12,
		backgroundColor: "#2E0F78",
		borderRadius: 20,
		paddingVertical: 10,
		paddingHorizontal: 8,
		overflow: "hidden",
	},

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
	hint: { fontFamily: "Poppins-Regular", fontSize: 14, color: "rgba(255, 255, 255, 0.7)" },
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
