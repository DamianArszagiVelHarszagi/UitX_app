import SmallHeader from "@/components/smallheader";
import { colors, fonts } from "@/styles/colors";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";

const savedData = [
	"Je naam en je e-mailadres",
	"Je wachtwoord, versleuteld",
	"Je profielfoto, als je er een kiest",
	"Je vriendcode en je vrienden",
	"De events die je bewaart, waar je naartoe gaat, je check-ins en je scores",
	"Je meldingscode, als je meldingen aanzet",
];

export default function Voorwaarden() {
	return (
		<View style={styles.screen}>
			<SmallHeader title="Voorwaarden" titleSize={36} backButton onBack={() => router.back()} />

			<ScrollView contentContainerStyle={styles.content}>
				<Text style={styles.note}>
					Dit is een voorlopige versie voor de demo. De echte gebruiksvoorwaarden en privacyverklaring komen van publiq.
				</Text>

				<Text style={styles.title}>Gebruiksvoorwaarden</Text>
				<Text style={styles.text}>
					UitX helpt je events vinden, bewaren en samen met vrienden naartoe gaan. De events komen uit de UiTdatabank van publiq.
				</Text>

				<Text style={styles.title}>Privacyverklaring</Text>
				<Text style={styles.text}>Dit bewaart UitX over jou:</Text>
				{savedData.map((item) => (
					<Text key={item} style={styles.text}>
						• {item}
					</Text>
				))}
				<Text style={styles.text}>
					Je locatie blijft op je gsm. Als je een stad kiest, sturen we alleen die stad mee om events in de buurt te zoeken.
				</Text>
				<Text style={styles.text}>
					Je kan je account altijd verwijderen in Instellingen. Dan is alles hierboven voorgoed weg.
				</Text>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: "#3B3B40" },
	content: { paddingHorizontal: 20, paddingBottom: 40, gap: 10 },
	note: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.green },
	title: { fontFamily: fonts.title, fontSize: 20, color: colors.white, marginTop: 14 },
	text: { fontFamily: fonts.body, fontSize: 16, color: colors.white },
});
