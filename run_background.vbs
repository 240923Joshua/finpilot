Set WshShell = CreateObject("WScript.Shell")
Dim cmdArgs, i
cmdArgs = ""
For i = 0 To WScript.Arguments.Count - 1
    If i > 0 Then cmdArgs = cmdArgs & " "
    cmdArgs = cmdArgs & WScript.Arguments(i)
Next
If cmdArgs <> "" Then
    WshShell.Run "cmd /c (" & cmdArgs & ")", 0, False
End If
