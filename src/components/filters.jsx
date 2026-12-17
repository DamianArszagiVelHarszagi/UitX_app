import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { Image } from "expo-image";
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

const panels = { category: "Categorie", when: "Wanneer", city: "Waar", price: "Prijs" };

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

const emptyPanel = {
	category: { category: "" },
	when: { when: "", date_from: "", date_to: "" },
	city: { city: "", coordinates: "", distance: "", region: "" },
	price: { price_max: "", free: "" },
};

function toDateString(date) {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
}

function shortDate(date) {
	const [, month, day] = date.split("-");
	return `${Number(day)} ${shortMonths[Number(month) - 1]}`;
}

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
			customTextStyle: { color: "#40404A", fontFamily: "Poppins-Bold" },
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
	const [panel, setPanel] = useState("category");
	const [draft, setDraft] = useState(value);
	const [price, setPrice] = useState(0);
	const [locating, setLocating] = useState(false);
	const { height } = useWindowDimensions();
	const whenScroll = useRef(null);
	const appliedWhileLocating = useRef(null);

	const isFree = Number(draft.free) === 1;
	const allBelgium = draft.region === "all";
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
		const price_max = !free && price > 0 && price < 50 ? price : "";
		let when = draft.when;
		if (when === "all" || (when === "date" && !draft.date_from)) when = "";
		const applied = { ...draft, when, city: draft.city.trim(), price_max, free };
		onChange(applied);
		appliedWhileLocating.current = locating ? applied : null;
		setVisible(false);
	}

	function clear() {
		const cleared = { ...value, ...emptyPanel[panel] };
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

	function chooseWhen(key) {
		if (key === "date") {
			setDraft({ ...draft, when: key });
		} else {
			setDraft({ ...draft, when: key, date_from: "", date_to: "" });
		}
	}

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
			setDraft((old) => ({ ...old, ...place }));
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
						<Image source={require("@/assets/icons/chevron_down_grey.svg")} style={styles.pillChevron} contentFit="contain" />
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
											<Image source={require("@/assets/icons/check_grey.svg")} style={styles.check} contentFit="contain" />
										</Animated.View>
									</Animated.View>
								</Pressable>
							);
						})}
					</ScrollView>
				)}

				{panel === "when" && (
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
									renderArrow={(direction) => (
										<Image
											source={
												direction === "left"
													? require("@/assets/icons/chevron_left_big_green.svg")
													: require("@/assets/icons/chevron_right_big_green.svg")
											}
											style={styles.arrow}
											contentFit="contain"
										/>
									)}
									theme={{
										calendarBackground: "#340C7F",
										monthTextColor: "#FFFFFF",
										textMonthFontFamily: "Reservation-Wide",
										textMonthFontSize: 16,
										textSectionTitleColor: "#FFFFFF",
										textDayHeaderFontFamily: "Poppins-Regular",
										textDayHeaderFontSize: 14,
										dayTextColor: "#FFFFFF",
										textDayFontFamily: "Poppins-Regular",
										textDayFontSize: 14,
										// wit met opacity, zo blijft het in het palet
										textDisabledColor: "rgba(255, 255, 255, 0.4)",
										textInactiveColor: "rgba(255, 255, 255, 0.4)",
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
							<Image source={require("@/assets/icons/search_green.svg")} style={styles.searchIcon} contentFit="contain" />
							<TextInput
								value={draft.city}
								onChangeText={changeCity}
								placeholder="Zoek een stad"
								placeholderTextColor="rgba(64, 64, 74, 0.6)"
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
							<Image source={require("@/assets/icons/pin_grey.svg")} style={styles.pin} contentFit="contain" />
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

const soft = { transitionDuration: 200, transitionTimingFunction: "ease-out" };

const styles = StyleSheet.create({
	row: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
	pill: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 41,
		paddingHorizontal: 12,
		borderRadius: 34,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#1EFF00",
	},
	pressed: { opacity: 0.7 },
	pillText: { fontFamily: "Reservation-Wide", fontSize: 14, color: "#40404A" },
	pillChevron: { width: 8.4, height: 5.17 },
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
	categoryOption: { paddingVertical: 8 },
	dateOption: { paddingVertical: 8 },
	optionText: { fontFamily: "Poppins-Regular", fontSize: 16, color: "#FFFFFF" },
	dateText: { transitionProperty: "color", ...soft },
	chosen: { fontFamily: "Poppins-Bold", color: "#1EFF00" },
	dateChoice: {
		flex: 1,
		marginHorizontal: 16,
		textAlign: "right",
		fontFamily: "Poppins-Regular",
		fontSize: 14,
		color: "#1EFF00",
	},
	calendarCard: {
		marginTop: 16,
		backgroundColor: "#340C7F",
		borderRadius: 20,
		paddingVertical: 8,
		paddingHorizontal: 8,
		overflow: "hidden",
	},
	arrow: { width: 17, height: 32 },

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
	check: { width: 15.45, height: 12.12 },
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

	block: { gap: 8 },
	search: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 40,
		paddingHorizontal: 16,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
	},
	searchIcon: { width: 14, height: 14 },
	input: { flex: 1, height: 40, padding: 0, fontFamily: "Poppins-Regular", fontSize: 14, color: "#40404A" },
	locationButton: {
		alignSelf: "flex-start",
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 36,
		paddingHorizontal: 12,
		borderRadius: 12,
		backgroundColor: "#1EFF00",
	},
	pin: { width: 10, height: 14.5 },
	locationText: { fontFamily: "Reservation-Wide", fontSize: 14, color: "#40404A" },
	hint: { fontFamily: "Poppins-Regular", fontSize: 14, color: "#FFFFFF" },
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
