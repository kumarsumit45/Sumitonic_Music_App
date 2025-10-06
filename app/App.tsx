import { ActivityIndicator, StatusBar, StyleSheet, View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import {setupPlayer,addTrack} from '../audioPlayerServices'
import MusicPlayer from './screens/MusicPlayer'

const App = () => {
    const [isPlayerReady,setIsPlayerReady]=useState(false)

    async function setup() {
        let isSetup = await setupPlayer() 

        if (isSetup){
            await addTrack()
        }

        setIsPlayerReady(isSetup)
    }

    useEffect(()=>{
        setup()
    },[])

    if(!isPlayerReady){
        return(
            <SafeAreaView>
                <ActivityIndicator />
            </SafeAreaView>
        )
    }



  return (
    <View style={styles.conatiner}>
         <StatusBar/>
         <MusicPlayer />

    </View>
       

    
  )
}



const styles = StyleSheet.create({
    conatiner:{
        flex:1
    }
})

export default App