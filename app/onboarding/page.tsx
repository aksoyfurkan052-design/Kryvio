import { HomeScreen } from "@/components/screens/HomeScreen"
import { publicReleaseMode } from "@/lib/publicRelease"

export default function Page(){ return <HomeScreen releaseMode={publicReleaseMode(process.env.KRYVIO_RELEASE_MODE)} /> }
