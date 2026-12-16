package com.nightshift.hostel404;
import java.io.*;
public class Desktop {
    public static void main(String[] args) throws Exception {
        Lan lan=new Lan(path->new FileInputStream(new File(args[0],path)),true);
        System.out.println(lan.hostUrl());
        Runtime.getRuntime().addShutdownHook(new Thread(lan::close));
    }
}
